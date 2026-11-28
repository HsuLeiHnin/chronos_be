import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { config } from './config/app.config';
import { openApiSpec } from './docs/openapi';
import { errorHandler } from './middleware/error.middleware';
import { authRoutes } from './routes/auth.routes';
import { userRoutes } from './routes/user.routes';
import { eventRoutes } from './routes/event.routes';
import { restaurantRoutes } from './routes/restaurant.routes';
import { bookingRoutes } from './routes/booking.routes';
import { aiRoutes } from './routes/ai.routes';

export class App {
  public app: express.Application;
  public env: string;

  constructor() {
    this.app = express();
    this.env = config.nodeEnv;
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    // Behind Render/Azure the client IP arrives in X-Forwarded-For; trust it only
    // when told how many proxies sit in front, or it could be faked.
    if (config.trustProxy > 0) {
      this.app.set('trust proxy', config.trustProxy);
    }

    this.app.use(helmet());
    this.app.use(
      cors({
        // Listed origins only. With none listed: any origin in development, none in production.
        origin: config.corsOrigins.length > 0 ? config.corsOrigins : config.nodeEnv !== 'production',
      }),
    );
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private initializeRoutes(): void {
    this.app.use('/auth', authRoutes);
    this.app.use('/users', userRoutes);
    this.app.use('/events', eventRoutes);
    this.app.use('/restaurants', restaurantRoutes);
    this.app.use('/bookings', bookingRoutes);
    this.app.use('/ai', aiRoutes);

    // API docs (Swagger UI). Off in production unless ENABLE_DOCS=true.
    if (config.nodeEnv !== 'production' || process.env.ENABLE_DOCS === 'true') {
      this.app.get('/docs/openapi.json', (_req, res) => {
        res.json(openApiSpec);
      });
      this.app.use(
        '/docs',
        swaggerUi.serve,
        swaggerUi.setup(openApiSpec, { swaggerOptions: { persistAuthorization: true } }),
      );
    }

    // Health check
    this.app.get('/health', (_req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandler);
  }
}
