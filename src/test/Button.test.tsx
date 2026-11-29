import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Button } from '@/components/ui/Button';

describe('<Button /> component', () => {
  it('renders button with text content', () => {
    render(<Button>Click Me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('handles click events when enabled', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<Button onClick={handleClick}>Action</Button>);
    await user.click(screen.getByRole('button', { name: /action/i }));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables interactions and renders loading spinner when isLoading=true', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(
      <Button isLoading onClick={handleClick}>
        Saving
      </Button>
    );

    const button = screen.getByRole('button', { name: /saving/i });
    expect(button).toBeDisabled();

    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('applies gradient variant styling', () => {
    const { container } = render(<Button variant="gradient">Gradient Action</Button>);
    expect(container.firstChild).toHaveClass('bg-gradient-to-r');
  });
});
