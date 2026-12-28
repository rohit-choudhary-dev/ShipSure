from rest_framework import serializers
from .models import Order

class OrderSerializer(serializers.ModelSerializer):
    is_new_customer = serializers.BooleanField(read_only=True)
    risk_percent = serializers.SerializerMethodField()

    class Meta:
        model = Order
        exclude = ["seller"]
        read_only_fields = [
            "id",
            "risk_score",
            "risk_level",
            "action",
            "reasons",
            "action_taken_at",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "order_amount": {"min_value": 1},
            "address_complete": {"required": True},
            "phone_verified": {"required": True},
        }

    def get_risk_percent(self, obj):
        if obj.risk_score is None:
            return None
        return round(obj.risk_score * 100)

    def validate(self, attrs):
        past_orders = attrs.get("past_orders", getattr(self.instance, "past_orders", 0))
        past_returns = attrs.get("past_returns", getattr(self.instance, "past_returns", 0))
        if past_returns > past_orders:
            raise serializers.ValidationError("past_returns cannot be greater than past_orders.")

        discount = attrs.get("discount_percent", getattr(self.instance, "discount_percent", 0))
        if discount < 0 or discount > 100:
            raise serializers.ValidationError("discount_percent must be between 0 and 100.")

        rate = attrs.get("pincode_return_rate", getattr(self.instance, "pincode_return_rate", 0))
        if rate < 0 or rate > 100:
            raise serializers.ValidationError("pincode_return_rate must be between 0 and 100.")

        return attrs