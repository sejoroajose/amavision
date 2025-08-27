import React from 'react'
import PropTypes from 'prop-types'

const Card = ({
  children,
  title,
  subtitle,
  headerAction,
  footer,
  className = '',
  padding = 'normal',
  shadow = 'md',
  border = false,
  hover = false,
  ...props
}) => {
  const paddingClasses = {
    none: 'p-0',
    small: 'p-2',
    normal: 'p-4 md:p-6',
    large: 'p-6 md:p-8',
  }

  const shadowClasses = {
    none: '',
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl',
  }

  // Use the 'card' class that's defined in your CSS
  const baseClasses = `
    card
    rounded-xl
    ${paddingClasses[padding]} 
    ${shadowClasses[shadow]}
    ${border ? 'border' : ''} 
    ${hover ? '' : 'hover:transform-none'} 
    ${className}
  `

  return (
    <div className={baseClasses} {...props}>
      {(title || headerAction) && (
        <div className="flex justify-between items-center mb-4">
          <div>
            {title && <h3 className="text-lg font-medium">{title}</h3>}
            {subtitle && <p className="mt-1 text-sm">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}

      <div className={!title && !headerAction ? '' : 'mt-2'}>{children}</div>

      {footer && <div className="mt-4 pt-3 border-t card-header">{footer}</div>}
    </div>
  )
}

Card.propTypes = {
  children: PropTypes.node,
  title: PropTypes.node,
  subtitle: PropTypes.node,
  headerAction: PropTypes.node,
  footer: PropTypes.node,
  className: PropTypes.string,
  padding: PropTypes.oneOf(['none', 'small', 'normal', 'large']),
  shadow: PropTypes.oneOf(['none', 'sm', 'md', 'lg', 'xl']),
  border: PropTypes.bool,
  hover: PropTypes.bool,
}

export default Card
