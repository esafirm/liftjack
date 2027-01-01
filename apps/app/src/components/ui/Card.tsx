import { ReactNode } from 'react'
import { View, ViewProps } from 'react-native'

interface Props extends ViewProps {
  children: ReactNode
  className?: string
}

// A section of a page: a hairline above and nothing around it. The gap between sections is the
// page's own.
export function Card({ children, className = '', ...rest }: Props) {
  return (
    <View className={`border-t border-surface-border pt-5 ${className}`} {...rest}>
      {children}
    </View>
  )
}
