import { ValidationError, ValidationPipe } from '@nestjs/common';
import { AppError, ErrorMessages } from './app-error';

interface ValidationIssue {
  field: string;
  message: string;
}

function collectIssues(errors: ValidationError[], parent = ''): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const error of errors) {
    const path = parent ? `${parent}.${error.property}` : error.property;
    if (error.constraints && Object.keys(error.constraints).length > 0) {
      for (const message of Object.values(error.constraints)) {
        issues.push({ field: path, message });
      }
    }
    if (error.children && error.children.length > 0) {
      issues.push(...collectIssues(error.children, path));
    }
  }
  return issues;
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: false,
    transform: true,
    validateCustomDecorators: true,
    exceptionFactory: (errors: ValidationError[]): AppError => {
      const issues = collectIssues(errors);
      const fields = [...new Set(issues.map((issue) => issue.field))];
      const message = issues[0]?.message || ErrorMessages.VALIDATION_ERROR;
      return new AppError(422, 'VALIDATION_ERROR', message || ErrorMessages.VALIDATION_ERROR, {
        fields,
        issues,
      });
    },
  });
}
