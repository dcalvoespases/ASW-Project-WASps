import { UserSelectorDropdown } from './UserSelectorDropdown'
import { ProfileDropdown } from './ProfileDropdown'
import styles from '../styles/UserSelector.module.css'

interface UserSelectorProps {
  className?: string
  dropDirection?: 'up' | 'down'
}

export const UserSelector = ({ className, dropDirection = 'down' }: UserSelectorProps) => {
  return (
    <div className={`${styles.section} ${className || ''}`}>
      <UserSelectorDropdown direction={dropDirection} />
      <ProfileDropdown direction={dropDirection} />
    </div>
  )
}

export default UserSelector
