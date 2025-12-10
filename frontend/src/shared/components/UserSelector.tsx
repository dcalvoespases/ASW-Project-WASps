import { UserSelectorDropdown } from './UserSelectorDropdown'
import { ProfileDropdown } from './ProfileDropdown'
import styles from '../styles/UserSelector.module.css'

export const UserSelector = () => {
  return (
    <div className={styles.section}>
      <UserSelectorDropdown />
      <ProfileDropdown />
    </div>
  )
}

export default UserSelector
