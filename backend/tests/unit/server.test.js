import { describe, expect, test } from '@jest/globals';
import { hashPassword, normalizeIssueImages } from '../../server.js';

describe('backend utility functions', () => {
  test('hashes passwords consistently as SHA-256 hex strings', () => {
    expect(hashPassword('campus-password')).toBe(
      'ecf8af18c5d6deb61ccb2f9be63e4299e6f1e8a8e6256362732b4d612abc6b12',
    );
    expect(hashPassword('campus-password')).toHaveLength(64);
  });

  test('normalizes valid image data URLs, removes invalid values, and caps the list', () => {
    const validImage = 'data:image/png;base64,abc';
    const images = normalizeIssueImages([
      ` ${validImage} `,
      'not-an-image',
      null,
      validImage,
      validImage,
      validImage,
      validImage,
      validImage,
    ]);

    expect(images).toEqual(Array(5).fill(validImage));
  });

  test('returns an empty list when no images are supplied', () => {
    expect(normalizeIssueImages()).toEqual([]);
  });
});
