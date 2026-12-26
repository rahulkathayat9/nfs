import { db } from "../../prisma/db";

export class BookingService {
    static async createBooking(data: {
        roomId: number,
        userId: number,
        checkInDate: string | Date,
        checkoutDate: string | Date
    }) {
        const checkInDate = new Date(data.checkInDate);
        const checkOutDate = new Date(data.checkoutDate);
        const dateNow = new Date();


        if (isNaN(checkInDate.getDate()) || isNaN(checkOutDate.getDate())) {
            throw new Error("Invalid Date type, Please choose the right date format")
        }
        else if (checkInDate >= checkOutDate) {
            throw new Error("check-out date cannot be before than check-in date")
        }
        else if (checkInDate < dateNow) {
            throw new Error("check-in date cannot be less than today")
        }

        const room = await db.orm.public.Room.where({ id: data.roomId }).first();
        if (!room) {
            throw new Error("Cannot find this room")
        }

        const existingBooking = await db.orm.public.Booking.where({
            roomId: data.roomId
        }).all();

        const isReserved = (existingBooking).some((booking) => {
            if (booking.status === "CANCELLED") return false;
            const bookingStart = new Date(booking.checkIn);
            const bookingEnd = new Date(booking.checkOut);
            return checkInDate < bookingStart && checkOutDate > bookingStart
        });
        if (!isReserved) {
            throw new Error("Room is already booked for the selected date range")
        }

        return await db.orm.public.Booking.create({
            roomId: data.roomId,
            userId: data.userId,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            status: "PENDING"
        })
    }

    static async getUserBooking(userId: number) {
        return await db.orm.public.Booking.where({ id: userId }).all();
    }
    static async getBookingById(bookingId: number, userId: number) {
        const booking = await db.orm.public.Booking.where({ id: bookingId }).first();

        if (!booking) {
            throw new Error("Booking not found")
        }
        if (booking.userId !== userId) {
            throw new Error("Unauthorized to view this booking")
        }
        return booking
    }
}