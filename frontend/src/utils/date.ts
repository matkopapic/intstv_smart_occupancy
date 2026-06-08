import type { Reservation } from '../types'

export function getTodayDateString() {
  return new Date().toISOString().slice(0, 10)
}

export function isReservationActive(reservation: Reservation, now = new Date()) {
  const startAt = new Date(reservation.startAt)
  const endAt = new Date(reservation.endAt)

  return startAt <= now && endAt > now
}

export function formatReservationWindow(startAt: string, endAt: string) {
  const start = new Date(startAt)
  const end = new Date(endAt)

  return `${formatHour(start)} - ${formatHour(end)}`
}

export function formatHour(date: Date) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function getSlotLabel(hour: number) {
  const start = new Date(Date.UTC(2026, 0, 1, hour, 0, 0))
  const end = new Date(Date.UTC(2026, 0, 1, hour + 1, 0, 0))

  return `${formatHour(start)} - ${formatHour(end)}`
}

export function getTodayReservationSlots() {
  return Array.from({ length: 13 }, (_, index) => index + 7)
}

export function isSlotReserved(reservations: Reservation[], hour: number) {
  return reservations.some((reservation) => reservation.hour === hour)
}
