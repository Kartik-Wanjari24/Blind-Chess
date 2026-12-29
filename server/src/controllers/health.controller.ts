import { Request, Response } from 'express';

export async function getHealth(_req: Request, res: Response) {
  res.status(200).json({
    success: true,
    message: 'Blind Chess API is running',
    timestamp: new Date().toISOString(),
  });
}
