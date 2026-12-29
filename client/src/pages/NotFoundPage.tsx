import { Link } from 'react-router-dom';
import Button from '@/components/ui/Button';
import Navbar from '@/components/layout/Navbar';
import ErrorState from '@/components/ui/ErrorState';

export default function NotFoundPage() {
  return (
    <>
      <Navbar>
        <h1 className="text-xl font-bold text-text-primary">Blind Chess</h1>
      </Navbar>
      <main className="container-page py-12">
        <ErrorState
          title="404 - Page Not Found"
          description="The page you're looking for doesn't exist or has been moved."
          showIcon={false}
          action={
            <Link to="/">
              <Button>Go Home</Button>
            </Link>
          }
        />
      </main>
    </>
  );
}
