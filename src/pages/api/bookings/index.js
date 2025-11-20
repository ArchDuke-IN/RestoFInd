import clientPromise from "../../../lib/mongodb";

export default async function handler(req, res) {
    const client = await clientPromise;
    const db = client.db("restofind");

    if (req.method === "POST") {
        try {
            const { userId, placeId, placeName, date, guests } = req.body;
            const booking = {
                userId,
                placeId,
                placeName,
                date: new Date(date),
                guests,
                createdAt: new Date(),
            };
            const result = await db.collection("bookings").insertOne(booking);
            res.status(201).json({ message: "Booking created", bookingId: result.insertedId });
        } catch (error) {
            res.status(500).json({ message: "Error creating booking", error: error.message });
        }
    } else if (req.method === "GET") {
        try {
            const { userId } = req.query;
            if (!userId) {
                return res.status(400).json({ message: "User ID is required" });
            }
            const bookings = await db.collection("bookings").find({ userId }).toArray();
            res.status(200).json(bookings);
        } catch (error) {
            res.status(500).json({ message: "Error fetching bookings", error: error.message });
        }
    } else {
        res.setHeader("Allow", ["POST", "GET"]);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
