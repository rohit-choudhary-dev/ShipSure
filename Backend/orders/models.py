from django.db import models

class Order(models.Model):
    class PaymentMethod(models.TextChoices):
        COD = "COD", "Cash on Delivery"
        PREPAID = "PREPAID", "Prepaid"

    class Source(models.TextChoices):
        MEESHO = "MEESHO", "Meesho"
        FLIPKART = "FLIPKART", "Flipkart"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        CONFIRMED = "CONFIRMED", "Confirmed"
        SHIPPED = "SHIPPED", "Shipped"
        DELIVERED = "DELIVERED", "Delivered"
        RETURNED = "RETURNED", "Returned"
        CANCELLED = "CANCELLED", "Cancelled"

    seller = models.ForeignKey(
        "sellers.Seller",
        on_delete=models.CASCADE,
        related_name="orders",
    )

    external_order_id = models.CharField(max_length=100)
    customer_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)
    customer_address = models.TextField(blank=True)
    pincode = models.CharField(max_length=10, blank=True)
    city = models.CharField(max_length=100, blank=True)
    product_name = models.CharField(max_length=255, blank=True)
    product_category = models.CharField(max_length=100, blank=True)

    source = models.CharField(
        max_length=20,
        choices=Source.choices,
        default=Source.OTHER,
    )
    payment_method = models.CharField(
        max_length=10,
        choices=PaymentMethod.choices,
        default=PaymentMethod.COD,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    order_amount = models.DecimalField(max_digits=12, decimal_places=2)
    return_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )
    discount_percent = models.FloatField(default=0)
    order_time = models.DateTimeField(null=True, blank=True)
    past_orders = models.PositiveIntegerField(default=0)
    past_returns = models.PositiveIntegerField(default=0)
    address_complete = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)
    pincode_return_rate = models.FloatField(default=0)

    risk_score = models.FloatField(null=True, blank=True)
    risk_level = models.CharField(max_length=10, blank=True)
    action = models.CharField(max_length=50, blank=True)
    reasons = models.JSONField(default=list, blank=True)
    action_taken = models.CharField(max_length=50, blank=True)
    action_taken_at = models.DateTimeField(null=True, blank=True)
    returned_at = models.DateTimeField(null=True, blank=True)
    seller_note = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["seller", "external_order_id"],
                name="unique_order_per_seller",
            )
        ]

    @property
    def is_new_customer(self):
        return self.past_orders == 0

    def __str__(self):
        return f"{self.external_order_id} - {self.customer_name}"