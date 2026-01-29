const { ApiError } = require('./errors');

const ALLOWED_FIELDS = new Set(['field1', 'field2', 'field3']);

function parseDateOrThrow(value, fieldName) {
  const d = new Date(value);
  if (isNaN(d.getTime())) {
    throw new ApiError(400, `Invalid ${fieldName} format`);
  }
  return d;
}

function parsePagination(req) {
  const page = req.query.page ? Number(req.query.page) : 1;
  const limit = req.query.limit ? Number(req.query.limit) : 200;

  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError(400, 'page must be an integer >= 1');
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
    throw new ApiError(400, 'limit must be an integer between 1 and 1000');
  }

  return { page, limit, skip: (page - 1) * limit };
}

function buildFilterAndField(req) {
  const { field, start_date, end_date } = req.query;

  if (!field || !ALLOWED_FIELDS.has(field)) {
    throw new ApiError(400, 'Invalid field. Use field1, field2, or field3');
  }

  const filter = {};
  if (start_date || end_date) {
    filter.timestamp = {};

    if (start_date) {
      const start = parseDateOrThrow(start_date, 'start_date');
      filter.timestamp.$gte = start;
    }

    if (end_date) {
      const end = parseDateOrThrow(end_date, 'end_date');
      end.setHours(23, 59, 59, 999);
      filter.timestamp.$lte = end;
    }

    if (
      filter.timestamp.$gte &&
      filter.timestamp.$lte &&
      filter.timestamp.$gte > filter.timestamp.$lte
    ) {
      throw new ApiError(400, 'Start date cannot be later than end date');
    }
  }

  return { field, filter };
}

module.exports = { buildFilterAndField, parsePagination };
