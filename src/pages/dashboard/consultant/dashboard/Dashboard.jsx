
import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { selectUser } from '../../../../features/slices/authSlice';
import { Euro, TrendingUp, CalendarDays, Star, User, Wifi, WifiOff } from 'lucide-react';
import { useUpdateOnlineStatusMutation, useGetMyEarningsDashboardQuery, useGetRecentClientsQuery } from '../../../../features/api/consultantApi';
import { socketService } from '../../../../services/socketService';
import toast from 'react-hot-toast';

const CLIENTS_PER_PAGE = 5;

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const ConsultantDashboard = () => {
  const user = useSelector(selectUser);
  const token = useSelector(state => state.auth.token);
  const [currentPage, setCurrentPage] = useState(1);
  const [isOnline, setIsOnline] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [updateOnlineStatus] = useUpdateOnlineStatusMutation();
  
  const { data: dashboardData, isLoading } = useGetMyEarningsDashboardQuery();
  const { data: recentClientsData, isLoading: isLoadingRecentClients } = useGetRecentClientsQuery();

  const recentClients = recentClientsData || [];

  const totalPages = Math.ceil(recentClients.length / CLIENTS_PER_PAGE);
  const totalClients = recentClients.length;
  const startResult = totalClients === 0 ? 0 : (currentPage - 1) * CLIENTS_PER_PAGE + 1;
  const endResult = Math.min(currentPage * CLIENTS_PER_PAGE, totalClients);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * CLIENTS_PER_PAGE;
    const endIndex = startIndex + CLIENTS_PER_PAGE;
    return recentClients.slice(startIndex, endIndex);
  }, [currentPage, recentClients]);

  const handlePageChange = useCallback(
    (nextPage) => {
      const safePage = Math.max(1, Math.min(nextPage, totalPages));
      setCurrentPage(safePage);
    },
    [totalPages],
  );

  const dashboard = dashboardData?.dashboard || {};

  const metrics = [
    {
      id: 'today',
      label: 'Today',
      value: `€${(dashboard.todayIncome || 0).toFixed(2)}`,
      valueSize: 'text-[28px]',
      icon: Euro,
      iconBg: 'bg-[#e9f9ef]',
      iconColor: 'text-green-600',
    },
    {
      id: 'week',
      label: 'This Week',
      value: `€${(dashboard.weekIncome || 0).toFixed(2)}`,
      valueSize: 'text-[28px]',
      icon: TrendingUp,
      iconBg: 'bg-[#fff5e5]',
      iconColor: 'text-[#ce9c0a]',
    },
    {
      id: 'month',
      label: 'This Month',
      value: `€${(dashboard.monthIncome || 0).toFixed(2)}`,
      valueSize: 'text-[30px]',
      icon: CalendarDays,
      iconBg: 'bg-[#e1e5fa]',
      iconColor: 'text-indigo-500',
    },
  ];

  if (isLoading || isLoadingRecentClients) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#6E35AE]" />
      </div>
    );
  }

  return (
    <section className='space-y-6 sm:space-y-8'>
      {/* Welcome header with online status */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className='dashboard-page-title'>
            Welcome back, {user?.name || 'Sarah'}
          </h1>
        </div>

      </div>

      {/* Earnings metric cards */}
      <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
        {metrics.map(
          ({ id, label, value, valueSize, icon: Icon, iconBg, iconColor }) => (
            <article
              key={id}
              className='flex flex-col gap-5 rounded-2xl border border-gray-100 bg-white p-6'
            >
              <div
                className={`flex size-10 items-center justify-center rounded-lg ${iconBg}`}
              >
                <Icon size={24} className={iconColor} aria-hidden='true' />
              </div>
              <div className='flex flex-col gap-2'>
                <p className='text-sm text-[#373737]'>{label}</p>
                <p
                  className={`${valueSize} font-semibold leading-none text-[#0c0c0c]`}
                >
                  {value}
                </p>
              </div>
            </article>
          ),
        )}
      </div>

      {/* Recent Clients */}
      <section className='rounded-xl border border-gray-100 bg-white p-4 sm:p-6 lg:p-8'>
        <h2 className='text-[28px] font-medium capitalize text-[#333333]'>
          Recent Clients
        </h2>

        <div className='mt-8 flex flex-col gap-5'>
          {paginatedClients.map((item) => (
            <div
              key={item.client?.id || item.lastSessionId}
              className='flex items-center justify-between rounded-xl border border-gray-100 bg-white p-4 sm:p-5'
            >
              <div className='flex items-center gap-4'>
                <div className='flex size-11 items-center justify-center rounded bg-[#d9d9d9] text-[#464646] overflow-hidden'>
                  {item.client?.avatar ? (
                    <img
                      src={item.client.avatar}
                      alt={item.client.name}
                      className='h-full w-full object-cover'
                    />
                  ) : (
                    <User size={26} aria-hidden='true' />
                  )}
                </div>
                <div className='flex flex-col gap-1.5'>
                  <p className='text-lg font-medium leading-none text-[#464646]'>
                    {item.client?.name || 'Unknown Client'}
                  </p>
                  <p className='text-sm text-[#464646]'>
                    Last session: {formatDate(item.lastInteractionAt)}
                  </p>
                </div>
              </div>

              <div className='flex items-center gap-2'>
                <Star
                  size={20}
                  fill='currentColor'
                  className='text-green-500/60'
                  aria-hidden='true'
                />
                <span className='text-sm text-[#464646]'>
                  {item.review?.rating ? `${item.review.rating}.0` : 'N/A'}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className='mt-8 flex flex-col gap-4 border-t border-gray-100 pt-6 md:flex-row md:items-center md:justify-between'>
          <p className='text-center text-sm font-medium text-green-500/60 sm:text-base md:text-left'>
            Showing {startResult} to {endResult} of {totalClients} results
          </p>

          <div className='flex w-full flex-wrap items-center justify-center gap-3 md:w-auto md:justify-end'>
            <button
              type='button'
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className='min-w-33 rounded-2xl border border-green-500/60  px-5 py-2 text-sm font-medium text-green-500/60  transition-all duration-200 ease-in-out sm:py-2.5 sm:text-base disabled:cursor-not-allowed disabled:opacity-50'
            >
              Previous
            </button>

            <button
              type='button'
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className='min-w-33 rounded-2xl border border-green-500/60  px-5 py-2 text-sm font-medium text-green-500/60  transition-all duration-200 ease-in-out sm:py-2.5 sm:text-base disabled:cursor-not-allowed disabled:opacity-50'
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </section>
  );
};

export default ConsultantDashboard;