import json

from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils.dateparse import parse_date
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from .models import Booking, RESERVATION_SLOT_CHOICES

def api_home(request):
    return JsonResponse({
        "message": "Welcome to the Little Lemon Booking API",
        "endpoints": {
            "bookings": "/api/bookings/"
        }
    })


@ensure_csrf_cookie
@require_http_methods(["GET", "POST"])
def bookings(request):

    # GET: Retrieve reservations
    if request.method == "GET":
        date_value = request.GET.get("date")

        reservations = Booking.objects.all().order_by(
            "reservation_date",
            "reservation_slot"
        )

        if date_value:
            selected_date = parse_date(date_value)

            if not selected_date:
                return JsonResponse(
                    {"error": "Invalid date. Use YYYY-MM-DD."},
                    status=400
                )

            reservations = reservations.filter(
                reservation_date=selected_date
            )

        data = [
            {
                "id": booking.id,
                "first_name": booking.first_name,
                "reservation_date": booking.reservation_date.isoformat(),
                "reservation_slot": booking.reservation_slot,
            }
            for booking in reservations
        ]

        return JsonResponse(data, safe=False)

    # POST: Create a reservation
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    if not isinstance(payload, dict):
        return JsonResponse({"error": "Expected a JSON object."}, status=400)

    first_name = payload.get("first_name")
    reservation_date = parse_date(
        payload.get("reservation_date", "")
        if isinstance(payload.get("reservation_date", ""), str)
        else ""
    )

    try:
        reservation_slot = int(payload.get("reservation_slot"))
    except (TypeError, ValueError):
        return JsonResponse(
            {"error": "A valid reservation slot is required."},
            status=400
        )
    valid_slots = {
        value for value, label in RESERVATION_SLOT_CHOICES
    }

    if reservation_slot not in valid_slots:
        return JsonResponse(
            {"error": "Please select a valid reservation time."},
            status=400
        )
    

    if not isinstance(first_name, str) or not first_name.strip():
        return JsonResponse({"error": "First name is required."}, status=400)

    if len(first_name.strip()) > 200:
        return JsonResponse({"error": "First name is too long."}, status=400)

    if not reservation_date:
        return JsonResponse(
            {"error": "A valid reservation date is required."},
            status=400
        )

    try:
        with transaction.atomic():
            booking = Booking.objects.create(
                first_name=first_name.strip(),
                reservation_date=reservation_date,
                reservation_slot=reservation_slot
            )
    except IntegrityError:
        return JsonResponse(
            {"error": "This time slot is already booked."},
            status=409
        )

    return JsonResponse(
        {
            "message": "Reservation created successfully.",
            "booking": {
                "id": booking.id,
                "first_name": booking.first_name,
                "reservation_date": booking.reservation_date.isoformat(),
                "reservation_slot": booking.reservation_slot,
            }
        },
        status=201
    )