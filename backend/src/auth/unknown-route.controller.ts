import { All, Controller } from '@nestjs/common';
import { ApiError } from '../common/api-error';

/** Any other address under `/api`, so the guard answers for those too. Registered after every other route. */
@Controller()
export class UnknownRouteController {
  @All(['', '*path'])
  notFound(): never {
    throw new ApiError(404, 'Not found');
  }
}
