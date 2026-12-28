from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.hashers import check_password
from rest_framework_simplejwt.tokens import RefreshToken
from .models import Seller
from .utils import verify_gst_api, hash_gst
from .serializers import SellerSignupSerializer, SellerLoginSerializer, SellerResponseSerializer

class VerifyGSTAPIView(APIView):
    def post(self, request):
        gstin = request.data.get('gstin', '').strip().upper()
        if Seller.objects.filter(gstin_hash=hash_gst(gstin)).exists():
            return Response({'error': 'GSTIN already exists.'}, status=status.HTTP_400_BAD_REQUEST)
        if not verify_gst_api(gstin):
            return Response({'error': 'GSTIN not verified.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'message': 'GSTIN verified.'})

class SignupAPIView(APIView):
    def post(self, request):
        serializer = SellerSignupSerializer(data=request.data)
        if serializer.is_valid():
            seller = serializer.save()
            return Response({'message': 'Signup successful. Your account is under review.', 'email': seller.email}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
class LoginAPIView(APIView):
    def post(self, request):
        serializer = SellerLoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            seller = Seller.objects.get(email=serializer.validated_data['email'])
        except Seller.DoesNotExist:
            return Response({'error': 'Email not found.'}, status=status.HTTP_404_NOT_FOUND)
        print('LOGIN PASSWORD:', repr(serializer.validated_data['password']))
        print('SAVED HASH:', seller.password[:40], len(seller.password))
        if not check_password(serializer.validated_data['password'], seller.password):
            return Response({'error': 'Incorrect password.'}, status=status.HTTP_401_UNAUTHORIZED)
        if not seller.is_gst_verified:
            return Response({'error': 'GSTIN is not verified.'}, status=status.HTTP_403_FORBIDDEN)
        if not seller.is_approved:
            return Response({'error': 'Your account is under review.'}, status=status.HTTP_403_FORBIDDEN)
        refresh = RefreshToken()
        refresh['seller_id'] = seller.id
        return Response({
            'message': 'Login successful.',
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'seller': SellerResponseSerializer(seller).data,
        })

         