import { useAuth } from '../../hooks/useAuth';

const AdminDashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="mt-2 text-gray-600">Welcome, {user?.name}</p>
          </div>

          <button
            onClick={() => void logout()}
            className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h2 className="text-xl font-semibold">Admin Account</h2>

          <p className="mt-3 text-gray-600">Name: {user?.name}</p>

          <p className="mt-2 text-gray-600">Email: {user?.email}</p>

          <p className="mt-2 text-gray-600">Role: {user?.role}</p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
