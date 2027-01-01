import { router } from 'expo-router'
import { useTranslation } from '@liftjack/shared'
import { Plus } from '../ui/icons'
import { IconButton, ListScreenSkeleton } from '../ui'

// The Programs page while it loads, its title and New button already real.
export function ProgramsSkeleton() {
  const { t } = useTranslation()
  return (
    <ListScreenSkeleton
      title={t('programs.title')}
      statCount={0}
      action={
        <IconButton
          icon={Plus}
          label={t('programs.newProgram')}
          variant="solid"
          size="md"
          onPress={() => router.push('/programs/new')}
        />
      }
    />
  )
}
