import { useEffect, useMemo, useState } from 'react'
import './Reservations.css'

const RESERVATION_SLOTS = Array.from(
  { length: 10 },
  (_, index) => 17 * 60 + index * 30
)

const PREFERRED_SLOT = 19 * 60

function getLocalISODate() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatTime(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}`
}

function formatReadableDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number)

  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function getCookie(name) {
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${name}=`))

  return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : ''
}

function Reservations() {
  const today = getLocalISODate()

  const [selectedDate, setSelectedDate] = useState(today)
  const [firstName, setFirstName] = useState('')
  const [selectedSlot, setSelectedSlot] = useState(PREFERRED_SLOT)

  const [reservations, setReservations] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState(null)

  const [refreshKey, setRefreshKey] = useState(0)

  // Fetch reservations whenever the selected date changes.
  useEffect(() => {
    const controller = new AbortController()

    async function loadReservations() {
      setIsLoading(true)
      setLoadError('')

      try {
        const response = await fetch(
          `/api/bookings/?date=${selectedDate}`,
          {
            credentials: 'same-origin',
            signal: controller.signal,
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Unable to load reservations.')
        }

        if (!Array.isArray(data)) {
          throw new Error('The server returned an unexpected response.')
        }

        setReservations(data)

        // Keep the current selection if it is still available.
        // Otherwise, choose 19:00 or the first available slot.
        const bookedSlots = new Set(
          data.map((booking) => Number(booking.reservation_slot))
        )

        setSelectedSlot((currentSlot) => {
          if (currentSlot !== null && !bookedSlots.has(currentSlot)) {
            return currentSlot
          }

          if (!bookedSlots.has(PREFERRED_SLOT)) {
            return PREFERRED_SLOT
          }

          return (
            RESERVATION_SLOTS.find((slot) => !bookedSlots.has(slot)) ?? null
          )
        })
      } catch (error) {
        if (!controller.signal.aborted) {
          setReservations([])
          setLoadError(error.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadReservations()

    return () => controller.abort()
  }, [selectedDate, refreshKey])

  const bookedSlots = useMemo(
    () =>
      new Set(
        reservations.map((booking) => Number(booking.reservation_slot))
      ),
    [reservations]
  )

  const sortedReservations = useMemo(
    () =>
      [...reservations].sort(
        (a, b) =>
          Number(a.reservation_slot) - Number(b.reservation_slot)
      ),
    [reservations]
  )

  function handleDateChange(event) {
    setSelectedDate(event.target.value)
    setNotice(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const name = firstName.trim()

    if (!name) {
      setFormError('Please enter your first name to reserve a table.')
      return
    }

    if (selectedSlot === null) {
      setFormError('Please select an available reservation time.')
      return
    }

    setIsSubmitting(true)
    setFormError('')
    setNotice(null)

    try {
      // The Django GET endpoint creates the CSRF cookie.
      let csrfToken = getCookie('csrftoken')

      if (!csrfToken) {
        await fetch(`/api/bookings/?date=${selectedDate}`, {
          credentials: 'same-origin',
        })

        csrfToken = getCookie('csrftoken')
      }

      if (!csrfToken) {
        throw new Error(
          'Security token unavailable. Please refresh the page and try again.'
        )
      }

      const response = await fetch('/api/bookings/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfToken,
        },
        body: JSON.stringify({
          first_name: name,
          reservation_date: selectedDate,
          reservation_slot: selectedSlot,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 409) {
          setRefreshKey((current) => current + 1)
        }

        throw new Error(data.error || 'Unable to create your reservation.')
      }

      setNotice({
        type: 'success',
        message: `We look forward to welcoming ${name} on ${formatReadableDate(selectedDate)} at ${formatTime(selectedSlot)}.`,
      })

      setFirstName('')
      setSelectedSlot(null)

      // Fetch the updated reservation list.
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setNotice({
        type: 'error',
        message: error.message,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="reservations-page">
      <div className="reservation-intro">
        <span className="reservation-eyebrow">Table Reservations</span>

        <h1>Reserve a Table</h1>

        <p>
          Choose your dining date and evening seating. Available times update
          automatically for the selected date.
        </p>
      </div>

      {notice && (
        <div
          className={`reservation-notice reservation-notice--${notice.type}`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          <p>{notice.message}</p>

          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="reservation-layout">
        {/* Booking form */}
        <section
          className="reservation-panel reservation-form-panel"
          aria-labelledby="booking-heading"
        >
          <div className="reservation-section-heading">
            <h2 id="booking-heading">Guest Details &amp; Seating</h2>
            <p>All three fields are required to hold your table.</p>
          </div>

          <form onSubmit={handleSubmit} className="reservation-form">
            <div className="reservation-field">
              <label htmlFor="first-name">First Name</label>

              <input
                id="first-name"
                type="text"
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value)
                  setFormError('')
                }}
                placeholder="e.g., Elena"
                autoComplete="given-name"
                maxLength={200}
                required
              />
            </div>

            <div className="reservation-field">
              <label htmlFor="reservation-date">Reservation Date</label>

              <input
                id="reservation-date"
                type="date"
                value={selectedDate}
                min={today}
                onChange={handleDateChange}
                required
              />

              <span className="reservation-field-hint">
                {selectedDate === today
                  ? `${formatReadableDate(selectedDate)} (Today)`
                  : formatReadableDate(selectedDate)}
              </span>
            </div>

            <div className="reservation-time-section">
              <div className="reservation-time-heading">
                <span className="reservation-field-label">
                  Reservation Time
                </span>

                <div className="reservation-legend">
                  <span>
                    <i className="legend-available" /> Available
                  </span>
                  <span>
                    <i className="legend-selected" /> Selected
                  </span>
                  <span>
                    <i className="legend-booked" /> Booked
                  </span>
                </div>
              </div>

              <div className="reservation-slots">
                {RESERVATION_SLOTS.map((slot) => {
                  const isBooked = bookedSlots.has(slot)
                  const isSelected = selectedSlot === slot

                  let slotClass = 'reservation-slot'

                  if (isBooked) {
                    slotClass += ' reservation-slot--booked'
                  } else if (isSelected) {
                    slotClass += ' reservation-slot--selected'
                  }

                  return (
                    <button
                      key={slot}
                      type="button"
                      className={slotClass}
                      disabled={isBooked || isLoading || isSubmitting}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedSlot(slot)
                        setFormError('')
                      }}
                    >
                      <span className="reservation-slot-time">
                        {formatTime(slot)}
                      </span>

                      <span className="reservation-slot-label">
                        {isBooked
                          ? 'Booked'
                          : isSelected
                            ? 'Selected'
                            : 'Available'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {formError && (
              <p className="reservation-form-error" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="reservation-submit"
              disabled={
                isLoading || isSubmitting || selectedSlot === null
              }
            >
              {isSubmitting ? 'Reserving...' : 'Reserve'}
            </button>
          </form>
        </section>

        {/* Existing reservations */}
        <aside className="reservation-panel reservation-ledger">
          <div className="reservation-section-heading">
            <span className="reservation-eyebrow">Evening Ledger</span>

            <h2>Reservations for {formatReadableDate(selectedDate)}</h2>
          </div>

          {loadError ? (
            <div className="reservation-load-error" role="alert">
              <p>{loadError}</p>

              <button
                type="button"
                onClick={() => setRefreshKey((current) => current + 1)}
              >
                Try again
              </button>
            </div>
          ) : isLoading ? (
            <p className="reservation-loading" role="status">
              Loading reservations...
            </p>
          ) : sortedReservations.length === 0 ? (
            <div className="reservation-empty">
              <span aria-hidden="true">✓</span>
              <p>No bookings for this date.</p>
            </div>
          ) : (
            <ul className="reservation-list" aria-live="polite">
              {sortedReservations.map((booking) => (
                <li key={booking.id} className="reservation-list-item">
                  <span className="reservation-guest">
                    {booking.first_name}
                  </span>

                  <span className="reservation-list-time">
                    {formatTime(Number(booking.reservation_slot))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </main>
  )
}

export default Reservations