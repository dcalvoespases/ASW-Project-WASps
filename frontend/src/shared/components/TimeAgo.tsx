import { useTranslation } from 'react-i18next';

interface TimeAgoProps {
  date: string | Date;
  className?: string;
}

export const TimeAgo = ({ date, className }: TimeAgoProps) => {
  const { t } = useTranslation();

  const getTimeAgo = (dateValue: string | Date) => {
    const time = new Date(dateValue).getTime();
    const now = new Date().getTime();
    const diffInSeconds = Math.floor((now - time) / 1000);
    
    if (diffInSeconds < 60) {
      return t('time_ago.now'); // O podrías usar segundos exactos si prefieres
    }

    const minutes = Math.floor(diffInSeconds / 60);
    if (minutes < 60) {
      return t('time_ago.minute', { count: minutes });
    }

    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return t('time_ago.hour', { count: hours });
    }

    const days = Math.floor(hours / 24);
    if (days < 30) {
      return t('time_ago.day', { count: days });
    }

    const months = Math.floor(days / 30);
    if (months < 12) {
      return t('time_ago.month', { count: months });
    }

    const years = Math.floor(days / 365);
    return t('time_ago.year', { count: years });
  };

  return (
    <span className={className} title={new Date(date).toLocaleString()}>
      {getTimeAgo(date)}
    </span>
  );
};
