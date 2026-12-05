import { PagePlaceholder } from '@/components/common/page-placeholder';

export function NotFoundPage() {
  return (
    <PagePlaceholder
      standalone
      portal="404 Not Found"
      title="Page Not Found"
      legacyFile="N/A"
      description="The requested route does not exist in the LGChem Management System."
      quickLinks={[
        { to: '/', label: 'Return to Home', icon: 'fa-solid fa-house', primary: true },
        { to: '/admin', label: 'Admin Portal', icon: 'fa-solid fa-user-shield' },
      ]}
    />
  );
}
