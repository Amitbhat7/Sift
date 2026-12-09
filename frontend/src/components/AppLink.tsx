import { forwardRef } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type AppLinkProps = Omit<LinkProps, 'to'> & {
  to?: string;
  href?: string;
};

export const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(function AppLink(
  { href, to, ...props },
  ref
) {
  return <Link ref={ref} to={to ?? href ?? '/'} {...props} />;
});
