import { Link } from 'react-router';
import { PageHead } from '../components/PageHead';

export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <div className="page">
      <PageHead title={`This ${what} doesn't exist`} />
      <div className="panel empty">
        <p>It may have been deleted.</p>
        <Link to="/">Go to the dashboard</Link>
      </div>
    </div>
  );
}
