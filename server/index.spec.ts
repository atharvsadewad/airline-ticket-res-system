import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { createServer } from "./index";

describe("reservation API", () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = createServer().listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Test server did not bind to a TCP port");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("books available seats and verifies ticket details with the booking email", async () => {
    const flightsResponse = await fetch(`${baseUrl}/api/flights`);
    const flightsData = await flightsResponse.json();
    const initialSeats = flightsData.flights.find(
      (flight: { number: string }) => flight.number === "AI101",
    ).availableSeats;

    const invalidBooking = await fetch(`${baseUrl}/api/booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        flightNumber: "NO-FLIGHT",
        passengerName: "A User",
        email: "a@b.com",
      }),
    });
    expect(invalidBooking.status).toBe(404);

    const bookingResponse = await fetch(`${baseUrl}/api/booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        flightNumber: "AI101",
        passengerName: "A User",
        email: "a.user@example.com",
      }),
    });
    expect(bookingResponse.status).toBe(200);
    const booking = await bookingResponse.json();
    expect(booking.success).toBe(true);

    const wrongEmailSearch = await fetch(`${baseUrl}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: booking.ticketId,
        bookingReference: booking.bookingReference,
        email: "wrong@example.com",
      }),
    });
    expect(wrongEmailSearch.status).toBe(404);

    const searchResponse = await fetch(`${baseUrl}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: booking.ticketId,
        bookingReference: booking.bookingReference,
        email: "A.User@example.com",
      }),
    });
    const searchResult = await searchResponse.json();
    expect(searchResult.success).toBe(true);
    expect(searchResult.ticket.passengerName).toBe("A User");

    const updatedFlightsResponse = await fetch(`${baseUrl}/api/flights`);
    const updatedFlights = await updatedFlightsResponse.json();
    expect(
      updatedFlights.flights.find(
        (flight: { number: string }) => flight.number === "AI101",
      ).availableSeats,
    ).toBe(initialSeats - 1);
  });

  it("rejects bookings when a flight has no seats remaining", async () => {
    for (let index = 0; index < 15; index += 1) {
      const response = await fetch(`${baseUrl}/api/booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flightNumber: "AI303",
          passengerName: `Passenger ${index}`,
          email: `passenger${index}@example.com`,
        }),
      });
      expect(response.status).toBe(200);
    }

    const soldOutResponse = await fetch(`${baseUrl}/api/booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        flightNumber: "AI303",
        passengerName: "Last Passenger",
        email: "last@example.com",
      }),
    });
    expect(soldOutResponse.status).toBe(409);
    expect((await soldOutResponse.json()).success).toBe(false);
  });
});
