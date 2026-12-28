import csv
import io
from datetime import timedelta
from decimal import Decimal, InvalidOperation

from django.db import models
from django.db.models import Avg, Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.authentication import BaseAuthentication
from rest_framework.decorators import action
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import AccessToken

from ML.predict import predict
from sellers.models import Seller
from .models import Order
from .serializers import OrderSerializer

class SellerJWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        header = request.headers.get('Authorization', '')
        if not header.startswith('Bearer '):
            return None
        try:
            token = AccessToken(header.split(' ')[1])
            seller = Seller.objects.get(id=token['seller_id'])
        except Exception:
            raise AuthenticationFailed('Invalid token.')
        seller.is_authenticated = True
        return (seller, None)

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    authentication_classes = [SellerJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Order.objects.filter(seller=self.request.user)
        risk_level = self.request.query_params.get("risk_level")
        if risk_level:
            queryset = queryset.filter(risk_level=risk_level.upper())
        return queryset

    def perform_create(self, serializer):
        order = serializer.save(seller=self.request.user)
        predict(order)

    def perform_update(self, serializer):
        order = serializer.save()
        predict(order)

    @action(detail=False, methods=["get"])
    def summary(self, request):
        orders = self.get_queryset()
        total = orders.count()
        high = orders.filter(risk_level="HIGH")
        returned = orders.filter(status="RETURNED").count()

        start = timezone.now().date() - timedelta(days=6)
        daily = (
            orders.filter(created_at__date__gte=start)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                orders=Count("id"),
                returns=Count("id", filter=models.Q(status="RETURNED")),
            )
            .order_by("day")
        )

        pincode_rows = (
            orders.exclude(pincode="")
            .values("pincode", "city")
            .annotate(
                total=Count("id"),
                high_count=Count("id", filter=models.Q(risk_level="HIGH")),
            )
            .order_by("-high_count")[:5]
        )
        pincode_rates = [
            {
                "pincode": row["pincode"],
                "city": row["city"],
                "rate": round(row["high_count"] * 100 / row["total"]) if row["total"] else 0,
            }
            for row in pincode_rows
        ]

        return Response({
            "total_orders": total,
            "high_risk": high.count(),
            "medium_risk": orders.filter(risk_level="MEDIUM").count(),
            "low_risk": orders.filter(risk_level="LOW").count(),
            "cod_orders": orders.filter(payment_method="COD").count(),
            "returned": returned,
            "return_rate": round(returned * 100 / total, 1) if total else 0,
            "amount_at_risk": high.aggregate(t=Sum("order_amount"))["t"] or 0,
            "estimated_money_saved": high.filter(action_taken="CANCELLED").aggregate(t=Sum("return_cost"))["t"] or 0,
            "average_risk": round(orders.aggregate(a=Avg("risk_score"))["a"] or 0, 2),
            "pending_action": high.exclude(action_taken__in=["CONFIRMED", "ASK_PREPAID", "CANCELLED"]).count(),
            "chart": list(daily),
            "pincode_rates": pincode_rates,
            "recent_high_risk": OrderSerializer(
                high.exclude(action_taken__in=["CONFIRMED", "ASK_PREPAID", "CANCELLED"]).order_by("-created_at")[:5], many=True
            ).data,
        })

    @action(detail=True, methods=["post"])
    def take_action(self, request, pk=None):
        order = self.get_object()
        chosen = (request.data.get("action_taken") or "").strip().upper()
        if chosen not in ["CONFIRMED", "ASK_PREPAID", "CANCELLED"]:
            return Response(
                {"error": "action_taken must be CONFIRMED, ASK_PREPAID or CANCELLED."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.action_taken = chosen
        order.action_taken_at = timezone.now()
        if chosen == "CONFIRMED":
            order.status = Order.Status.CONFIRMED
        elif chosen == "CANCELLED":
            order.status = Order.Status.CANCELLED
        order.save(update_fields=["action_taken", "action_taken_at", "status", "updated_at"])
        return Response(OrderSerializer(order).data)

    @action(detail=False, methods=["post"], parser_classes=[MultiPartParser, FormParser])
    def upload_csv(self, request):
        file = request.FILES.get("file")
        if not file or not file.name.lower().endswith(".csv"):
            return Response({"error": "Please upload a CSV file."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            text = file.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return Response({"error": "CSV must be UTF-8 encoded."}, status=status.HTTP_400_BAD_REQUEST)

        rows = list(csv.DictReader(io.StringIO(text)))
        if len(rows) > 500:
            return Response({"error": "Maximum 500 orders allowed per upload."}, status=status.HTTP_400_BAD_REQUEST)

        created, updated, errors = 0, 0, []

        for index, row in enumerate(rows, start=2):
            try:
                external_id = (row.get("external_order_id") or "").strip()
                customer = (row.get("customer_name") or "").strip()
                if not external_id or not customer:
                    raise ValueError("external_order_id and customer_name are required")

                order, was_created = Order.objects.update_or_create(
                    seller=request.user,
                    external_order_id=external_id,
                    defaults={
                        "customer_name": customer,
                        "phone": (row.get("phone") or "").strip(),
                        "customer_address": (row.get("customer_address") or "").strip(),
                        "pincode": (row.get("pincode") or "").strip(),
                        "city": (row.get("city") or "").strip(),
                        "product_name": (row.get("product_name") or "").strip(),
                        "product_category": (row.get("product_category") or "").strip(),
                        "source": (row.get("source") or "OTHER").strip().upper(),
                        "payment_method": (row.get("payment_method") or "COD").strip().upper(),
                        "order_amount": Decimal(row.get("order_amount") or "0"),
                        "return_cost": Decimal(row.get("return_cost") or "0"),
                        "discount_percent": float(row.get("discount_percent") or 0),
                        "past_orders": int(row.get("past_orders") or 0),
                        "past_returns": int(row.get("past_returns") or 0),
                        "address_complete": (row.get("address_complete") or "").strip().lower() in ["1", "true", "yes"],
                        "phone_verified": (row.get("phone_verified") or "").strip().lower() in ["1", "true", "yes"],
                        "pincode_return_rate": float(row.get("pincode_return_rate") or 0),
                    },
                )
                predict(order)
                created += int(was_created)
                updated += int(not was_created)
            except (ValueError, InvalidOperation) as exc:
                errors.append({"row": index, "error": str(exc)})

        return Response({"created": created, "updated": updated, "errors": errors})