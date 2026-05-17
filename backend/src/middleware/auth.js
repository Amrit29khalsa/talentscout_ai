import jwt from 'jsonwebtoken';
import Company from '../models/Company.js';

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401);
      throw new Error('Not authorized — no token provided');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const company = await Company.findById(decoded.id).select('-password');

    if (!company) {
      res.status(401);
      throw new Error('Company account not found');
    }

    req.company = company;
    next();
  } catch (error) {
    next(error);
  }
};

export default protect;