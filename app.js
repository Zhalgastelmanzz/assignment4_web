require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const { ApiError, asyncHandler, errorMiddleware } = require('./helpers/errors');
const { buildFilterAndField, parsePagination } = require('./helpers/validate');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

const measurementSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, required: true, index: true },
    field1: { type: Number, required: true },
    field2: { type: Number, required: true },
    field3: { type: Number, required: true }
  },
  { versionKey: false }
);

const Measurement = mongoose.model('Measurement', measurementSchema);


app.get(
  '/api/measurements',
  asyncHandler(async (req, res) => {
    const { field, filter } = buildFilterAndField(req);
    const { page, limit, skip } = parsePagination(req);

    const [total, rows] = await Promise.all([
      Measurement.countDocuments(filter),
      Measurement.find(filter)
        .select(`timestamp ${field}`)
        .sort({ timestamp: 1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    if (total === 0) {
      throw new ApiError(404, 'No data found for the selected date range');
    }

    res.json({
      meta: {
        field,
        page,
        limit,
        total,
        pageCount: Math.ceil(total / limit)
      },
      data: rows
    });
  })
);


app.get(
  '/api/measurements/metrics',
  asyncHandler(async (req, res) => {
    const { field, filter } = buildFilterAndField(req);

    const agg = await Measurement.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avg: { $avg: `$${field}` },
          min: { $min: `$${field}` },
          max: { $max: `$${field}` },
          stdDev: { $stdDevPop: `$${field}` }
        }
      }
    ]);

    const result = agg[0] || {
      count: 0,
      avg: null,
      min: null,
      max: null,
      stdDev: null
    };

    res.json({ field, ...result });
  })
);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.use(errorMiddleware);

app.listen(port, () => {
  console.log(`Server running → http://localhost:${port}`);
});
