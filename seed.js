require('dotenv').config();
const mongoose = require('mongoose');

const measurementSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, required: true, index: true },
    field1: { type: Number, required: true },
    field2: { type: Number, required: true },
    field3: { type: Number, required: true },
  },
  { versionKey: false }
);

const Measurement = mongoose.model('Measurement', measurementSchema);

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Подключено к БД');

    await Measurement.deleteMany({});
    console.log('Старая коллекция очищена');

    const data = [];
    const startDate = new Date('2024-01-01');

    if (isNaN(startDate.getTime())) {
      throw new Error('Неверная начальная дата');
    }

    let current = new Date(startDate);

    for (let i = 0; i < 365; i++) {
      const dayOfYear = i;
      const seasonalTemp = 15 + 15 * Math.sin((dayOfYear / 365) * Math.PI * 2);

      data.push({
        timestamp: new Date(current),
        field1: seasonalTemp + (Math.random() * 10 - 5),
        field2: 40 + Math.random() * 50,
        field3: 3 + Math.random() * 20,
      });

      current.setDate(current.getDate() + 1);
    }

    await Measurement.insertMany(data);
    console.log(`Добавлено ${data.length} записей за ${startDate.getFullYear()} год`);
    process.exit(0);
  })
  .catch((err) => {
    console.error('Ошибка:', err.message);
    process.exit(1);
  });
