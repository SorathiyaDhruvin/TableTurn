import express from "express";

const app = express();

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "TableTurn API is running"
    });
});

const PORT = process.env.PORT || 3000;

app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});