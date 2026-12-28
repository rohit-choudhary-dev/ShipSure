import re
from rest_framework import serializers
from django.contrib.auth.hashers import make_password
from .models import Seller
from .utils import encrypt_gst, hash_gst, verify_gst_api

class SellerSignupSerializer(serializers.ModelSerializer):
    gstin = serializers.CharField(max_length=15, write_only=True)
    password = serializers.CharField(write_only=True)
    marketplace_other = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = Seller
        fields = ['business_name', 'owner_name', 'gstin', 'marketplace', 'marketplace_other', 'seller_id', 'phone', 'email', 'password']

    def validate_business_name(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError('At least 3 characters.')
        if not re.match(r'^[A-Za-z0-9\s&.\-]+$', value):
            raise serializers.ValidationError('Invalid business name.')
        return value

    def validate_owner_name(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError('At least 3 characters.')
        if not re.match(r'^[A-Za-z\s]+$', value):
            raise serializers.ValidationError('Invalid name.')
        words = value.split()
        if len(words) < 2:
            raise serializers.ValidationError('Enter full name.')
        if any(len(word) < 2 for word in words):
            raise serializers.ValidationError('Invalid name.')
        return value

    def validate_gstin(self, value):
        value = value.strip().upper()
        if len(value) != 15:
            raise serializers.ValidationError('Must be 15 characters.')
        if not re.match(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$', value):
            raise serializers.ValidationError('Invalid GSTIN.')
        if Seller.objects.filter(gstin_hash=hash_gst(value)).exists():
            raise serializers.ValidationError('GSTIN already exists.')
        if not verify_gst_api(value):
            raise serializers.ValidationError('GSTIN not verified.')
        return value

    def validate_marketplace(self, value):
        if value not in ['Meesho', 'Amazon', 'Flipkart', 'Shopify', 'Myntra', 'Other']:
            raise serializers.ValidationError('Invalid marketplace.')
        return value

    def validate_seller_id(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError('At least 3 characters.')
        if not re.match(r'^[A-Za-z0-9\-_]+$', value):
            raise serializers.ValidationError('Invalid seller ID.')
        return value

    def validate_phone(self, value):
        value = value.strip()
        if len(value) != 10 or not value.isdigit():
            raise serializers.ValidationError('Must be 10 digits.')
        if not re.match(r'^[6-9][0-9]{9}$', value):
            raise serializers.ValidationError('Invalid phone.')
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if not re.match(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$', value):
            raise serializers.ValidationError('Invalid email.')
        if Seller.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already exists.')
        return value

    def validate_password(self, value):
        if len(value) != 8:
            raise serializers.ValidationError('Must be 8 characters.')
        if not re.search(r'[A-Z]', value) or not re.search(r'[a-z]', value) or not re.search(r'[0-9]', value) or not re.search(r'[!@#$%^&*]', value) or ' ' in value:
            raise serializers.ValidationError('Weak password.')
        return value

    def validate(self, data):
        if data.get('marketplace') == 'Other':
            other = data.get('marketplace_other', '').strip()
            if len(other) < 2:
                raise serializers.ValidationError({'marketplace_other': 'Enter marketplace name.'})
            data['marketplace'] = other
        return data

    def create(self, validated_data):
        validated_data.pop('marketplace_other', None)
        gstin = validated_data.pop('gstin')
        validated_data['gstin_encrypted'] = encrypt_gst(gstin)
        validated_data['gstin_hash'] = hash_gst(gstin)
        validated_data['password'] = make_password(validated_data['password'])
        validated_data['is_gst_verified'] = True
        validated_data['is_approved'] = True
        return Seller.objects.create(**validated_data)

class SellerLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

class SellerResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Seller
        fields = ['id', 'business_name', 'owner_name', 'marketplace', 'seller_id', 'phone', 'email', 'is_gst_verified', 'is_approved']