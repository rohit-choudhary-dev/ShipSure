from django.urls import path
from .views import SignupAPIView, LoginAPIView, VerifyGSTAPIView

urlpatterns = [
    path('signup/', SignupAPIView.as_view()),
    path('login/', LoginAPIView.as_view()),
    path('verify-gst/', VerifyGSTAPIView.as_view()),
]