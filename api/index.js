const { app, connectDatabase } = require('../server');

let dbReadyPromise = null;

async function ensureDbConnected() {
  if (!dbReadyPromise) {
    dbReadyPromise = connectDatabase().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureDbConnected();
    return app(req, res);
  } catch (err) {
    console.error('Database connection error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed.',
    });
  }
};
