from django.db import models

class Seller(models.Model):
    business_name = models.CharField(max_length=100)
    owner_name = models.CharField(max_length=100)
    gstin_encrypted = models.CharField(max_length=255,unique=True)
    gstin_hash = models.CharField(max_length=64, unique=True)
    marketplace = models.CharField(max_length=100)
    seller_id = models.CharField(max_length=50)
    phone = models.CharField(max_length=10)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=200)
    is_gst_verified = models.BooleanField(default=False)
    is_approved = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.business_name