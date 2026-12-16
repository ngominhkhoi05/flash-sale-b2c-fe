import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthFooter } from './AuthFooter';
import { TestWrapper } from '@/__tests__/test-wrapper';
import { ROUTES } from '@/lib/constants';

describe('AuthFooter', () => {
  it('renders the copyright text', () => {
    render(
      <TestWrapper>
        <AuthFooter />
      </TestWrapper>
    );
    expect(
      screen.getByText(/© 2026 Vibe Mart\. Tất cả các quyền được bảo lưu\./i)
    ).toBeInTheDocument();
  });

  it('renders working terms/privacy links and disables contact link', () => {
    render(
      <TestWrapper>
        <AuthFooter />
      </TestWrapper>
    );
    expect(
      screen.getByRole('link', { name: /Điều khoản dịch vụ/i })
    ).toHaveAttribute('href', ROUTES.TERMS);
    expect(
      screen.getByRole('link', { name: /Chính sách bảo mật/i })
    ).toHaveAttribute('href', ROUTES.PRIVACY);
    expect(screen.queryByRole('link', { name: /Liên hệ/i })).not.toBeInTheDocument();
    const contactEl = screen.getByText(/Liên hệ/i);
    expect(contactEl).toHaveAttribute('aria-disabled', 'true');
    expect(contactEl).toHaveAttribute('title', 'Tính năng sắp ra mắt');
    expect(contactEl.className).toContain('opacity-50');
  });
});
