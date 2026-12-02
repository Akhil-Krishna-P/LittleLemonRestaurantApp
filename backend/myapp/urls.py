from django.urls import path
from . import views

urlpatterns = [
    path("", views.api_home, name="api-home"),
    path("bookings/", views.bookings, name="bookings"),
]