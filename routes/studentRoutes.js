const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Student = require('../models/Student');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function checkValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
    return false;
  }
  return true;
}

const idValidation = [
  param('id').isMongoId().withMessage('Invalid student ID format'),
];

const marksValidation = [
  body('marks')
    .optional()
    .isArray()
    .withMessage('Marks must be an array'),
  body('marks.*.subject')
    .trim()
    .notEmpty()
    .withMessage('Each mark entry must include a subject'),
  body('marks.*.score')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Each mark score must be a number between 0 and 100')
    .toFloat(),
];

const SORT_MAP = {
  marks: { avgMarks: 1, _id: 1 },
  '-marks': { avgMarks: -1, _id: 1 },
  name: { name: 1, _id: 1 },
  '-name': { name: -1, _id: 1 },
  enrolledAt: { enrolledAt: 1, _id: 1 },
  '-enrolledAt': { enrolledAt: -1, _id: 1 },
};

// GET /api/students (auth required) - paginated, searchable, sortable by avgMarks/name/enrolledAt
router.get(
  '/',
  authMiddleware,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1 })
      .withMessage('limit must be a positive integer'),
    query('sort')
      .optional()
      .isIn(Object.keys(SORT_MAP))
      .withMessage(
        `sort must be one of: ${Object.keys(SORT_MAP).join(', ')}`
      ),
  ],
  async (req, res, next) => {
    try {
      if (!checkValidation(req, res)) return;

      const page = req.query.page ? parseInt(req.query.page, 10) : 1;
      const requestedLimit = req.query.limit
        ? parseInt(req.query.limit, 10)
        : 10;
      const limit = Math.min(requestedLimit, 100);
      const search = (req.query.search || '').trim();
      const sortKey = req.query.sort || '-enrolledAt';
      const sortStage = SORT_MAP[sortKey] || SORT_MAP['-enrolledAt'];

      const pipeline = [];

      if (search) {
        pipeline.push({
          $match: {
            name: { $regex: escapeRegex(search), $options: 'i' },
          },
        });
      }

      pipeline.push({
        $addFields: {
          avgMarks: {
            $round: [{ $ifNull: [{ $avg: '$marks.score' }, 0] }, 2],
          },
        },
      });

      pipeline.push({ $sort: sortStage });

      pipeline.push({
        $facet: {
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          metadata: [{ $count: 'total' }],
        },
      });

      const [result] = await Student.aggregate(pipeline);
      const data = result ? result.data : [];
      const total =
        result && result.metadata && result.metadata[0]
          ? result.metadata[0].total
          : 0;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

      return res.status(200).json({
        success: true,
        data,
        total,
        page,
        limit,
        totalPages,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/students/:id (auth required)
router.get('/:id', authMiddleware, idValidation, async (req, res, next) => {
  try {
    if (!checkValidation(req, res)) return;

    const student = await Student.findById(req.params.id).lean();
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.',
      });
    }

    const avgMarks =
      student.marks && student.marks.length > 0
        ? Number(
            (
              student.marks.reduce((acc, m) => acc + m.score, 0) /
              student.marks.length
            ).toFixed(2)
          )
        : 0;

    return res.status(200).json({
      success: true,
      data: { ...student, avgMarks },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/students (PUBLIC - used by student registration form and authenticated dashboard)
router.post(
  '/',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('rollNumber')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 30 })
      .withMessage('Roll number cannot exceed 30 characters'),
    body('email')
      .optional({ values: 'falsy' })
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),
    body('message')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Message cannot exceed 1000 characters'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean')
      .toBoolean(),
    ...marksValidation,
  ],
  async (req, res, next) => {
    try {
      if (!checkValidation(req, res)) return;

      const { name, rollNumber, email, message, marks, isActive } = req.body;

      const student = new Student({
        name,
        rollNumber: rollNumber || undefined,
        email: email || undefined,
        message: message || undefined,
        marks: Array.isArray(marks) ? marks : [],
        isActive: isActive !== undefined ? isActive : true,
      });

      await student.save();

      return res.status(201).json({
        success: true,
        id: student._id.toString(),
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/students/:id (auth required) - full update
router.put(
  '/:id',
  authMiddleware,
  [
    ...idValidation,
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('rollNumber')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 30 })
      .withMessage('Roll number cannot exceed 30 characters'),
    body('email')
      .optional({ values: 'falsy' })
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),
    body('message')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Message cannot exceed 1000 characters'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean')
      .toBoolean(),
    ...marksValidation,
  ],
  async (req, res, next) => {
    try {
      if (!checkValidation(req, res)) return;

      const student = await Student.findById(req.params.id);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
        });
      }

      student.name = req.body.name;
      student.rollNumber = req.body.rollNumber || undefined;
      student.email = req.body.email || undefined;
      student.message = req.body.message || undefined;
      student.marks = Array.isArray(req.body.marks) ? req.body.marks : [];
      if (req.body.isActive !== undefined) {
        student.isActive = req.body.isActive;
      }

      await student.save();

      return res.status(200).json({
        success: true,
        data: student,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/students/:id (auth required) - partial update
router.patch(
  '/:id',
  authMiddleware,
  [
    ...idValidation,
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Name cannot be empty')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('rollNumber')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 30 })
      .withMessage('Roll number cannot exceed 30 characters'),
    body('email')
      .optional({ values: 'falsy' })
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),
    body('message')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Message cannot exceed 1000 characters'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean')
      .toBoolean(),
    ...marksValidation,
  ],
  async (req, res, next) => {
    try {
      if (!checkValidation(req, res)) return;

      const student = await Student.findById(req.params.id);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
        });
      }

      if (req.body.name !== undefined) student.name = req.body.name;
      if (req.body.rollNumber !== undefined) {
        student.rollNumber = req.body.rollNumber || undefined;
      }
      if (req.body.email !== undefined) {
        student.email = req.body.email || undefined;
      }
      if (req.body.message !== undefined) {
        student.message = req.body.message || undefined;
      }
      if (req.body.marks !== undefined) student.marks = req.body.marks;
      if (req.body.isActive !== undefined) student.isActive = req.body.isActive;

      await student.save();

      return res.status(200).json({
        success: true,
        data: student,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/students/:id (auth required + admin only)
router.delete(
  '/:id',
  authMiddleware,
  requireRole('admin'),
  idValidation,
  async (req, res, next) => {
    try {
      if (!checkValidation(req, res)) return;

      const deleted = await Student.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
        });
      }

      return res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
