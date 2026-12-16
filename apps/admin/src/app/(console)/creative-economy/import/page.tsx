import { can, currentAdmin } from '@/lib/admin';
import { OrgImportForm } from './import-form';

export const metadata = { title: 'Import organisations' };

export default async function ImportPage() {
  const me = await currentAdmin();
  if (!can(me.permissions, 'creative-economy.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Creative Economy.
      </div>
    );
  }
  return (
    <>
      <div className="page-head">
        <h1>Import organisations</h1>
        <p>Bring in many organisations at once. You see a report before anything is saved.</p>
      </div>
      <OrgImportForm />
    </>
  );
}
