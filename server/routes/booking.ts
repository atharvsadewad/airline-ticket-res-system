import { RequestHandler } from "express";
import { BookingRequest, BookingResponse } from "@shared/api";
import { getFlight, reserveSeat } from "./flights";

type Booking = {
  ticketId: string;
  bookingReference: string;
  flightNumber: string;
  from: string;
  to: string;
  passengerName: string;
  email: string;
  status: string;
};

const bookings = new Map<string, Booking>();

function generateId(prefix: string): string {
  return prefix + Math.random().toString(36).substring(2, 10).toUpperCase();
}

export const handleBooking: RequestHandler = (req, res) => {
  const body = req.body as Partial<BookingRequest> | undefined;
  const flightNumber =
    typeof body?.flightNumber === "string" ? body.flightNumber.trim() : "";
  const passengerName =
    typeof body?.passengerName === "string" ? body.passengerName.trim() : "";
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (
    !flightNumber ||
    !passengerName ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return res.status(400).json({
      success: false,
      message: "A flight, passenger name, and valid email are required",
    } as BookingResponse);
  }

  const flight = getFlight(flightNumber);
  if (!flight) {
    return res.status(404).json({
      success: false,
      message: "Flight not found",
    } as BookingResponse);
  }

  if (flight.availableSeats < 1) {
    return res.status(409).json({
      success: false,
      message: "This flight has no available seats",
    } as BookingResponse);
  }

  const reservedFlight = reserveSeat(flight.number);
  if (!reservedFlight) {
    return res.status(409).json({
      success: false,
      message: "This flight has no available seats",
    } as BookingResponse);
  }

  const ticketId = generateId("TKT");
  const bookingReference = generateId("BR");

  bookings.set(ticketId, {
    ticketId,
    bookingReference,
    flightNumber: reservedFlight.number,
    from: reservedFlight.from,
    to: reservedFlight.to,
    passengerName,
    email,
    status: "Confirmed",
  });

  res.json({
    success: true,
    message: `Ticket booked successfully for ${passengerName}!`,
    ticketId,
    bookingReference,
  } as BookingResponse);
};

export function getBooking(
  ticketId: string,
  bookingReference: string,
  email: string,
) {
  const booking = bookings.get(ticketId);
  if (
    booking &&
    booking.bookingReference === bookingReference &&
    booking.email === email.trim().toLowerCase()
  ) {
    return booking;
  }
  return null;
}
