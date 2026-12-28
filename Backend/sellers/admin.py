from django.contrib import admin
from .models import Seller

@admin.register(Seller)
class SellerAdmin(admin.ModelAdmin):
    list_display = ['business_name', 'email', 'is_gst_verified', 'is_approved']
    list_editable = ['is_approved']