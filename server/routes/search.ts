import { RequestHandler } from "express";
import { SearchRequest, SearchResponse } from "@shared/api";
import { getBooking } from "./booking";

export const handleSearch: RequestHandler = (req, res) => {
  const body = req.body as Partial<SearchRequest> | undefined;
  const ticketId =
    typeof body?.ticketId === "string" ? body.ticketId.trim() : "";
  const bookingReference =
    typeof body?.bookingReference === "string"
      ? body.bookingReference.trim()
      : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";

  if (!ticketId || !bookingReference || !email) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    } as SearchResponse);
  }

  const booking = getBooking(ticketId, bookingReference, email);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found. Please check your booking details.",
    } as SearchResponse);
  }

  res.json({
    success: true,
    message: `Booking found for ${booking.passengerName}`,
    ticket: {
      ticketId: booking.ticketId,
      bookingReference: booking.bookingReference,
      flightNumber: booking.flightNumber,
      from: booking.from,
      to: booking.to,
      passengerName: booking.passengerName,
      status: booking.status,
    },
  } as SearchResponse);
};
