// Radius system (Nuxt UI derives its scale from --ui-radius = 8px: md 12, lg 16, xl 24, 2xl 32).
//  - Every field-like control uses ONE step (lg = 16px) and the same fill, so they read as one family.
//  - Surfaces (cards, modals) use the same lg step; large decorative panels use 2xl.
//  - Buttons are full pills, as in the approved design (intentional exception).
//  - Never use arbitrary values like rounded-[28px]; stay on the scale so --ui-radius still controls it.
const field = 'rounded-lg bg-white/5!'

export default defineAppConfig({
    ui: {
        colors: {
            primary: 'blue',
            secondary: 'fuchsia',
            neutral: 'zinc',
            success: 'emerald',
            info: 'blue',
            warning: 'amber',
            error: 'red'
        },

        button: {
            slots: {
                base: 'rounded-full font-semibold'
            },
            variants: {
                // Brand buttons: gradient fill / gradient outline (see main.css)
                variant: {
                    brand: 'cv-primary-btn h-12 lg:h-14 justify-center px-10 text-base text-white',
                    'brand-outline': 'cv-outline-btn h-12 lg:h-14 justify-center px-10 text-base text-default'
                }
            },
            compoundVariants: [
                { variant: 'brand-outline', class: { label: 'cv-gradient-text' } }
            ],
            defaultVariants: {
                size: 'lg'
            }
        },

        // Fields share the brand button height (48px, 56px on desktop) and use a 16px radius (Nuxt UI scale: rounded-lg = 2 x --ui-radius).
        input: {
            slots: {
                base: `h-12 lg:h-14 ${field}`
            },
            variants: {
                size: {
                    lg: { base: 'px-3 text-sm lg:text-base', leading: 'ps-3', trailing: 'pe-3', leadingIcon: 'size-5', trailingIcon: 'size-5' }
                }
            },
            defaultVariants: {
                size: 'lg'
            }
        },

        inputDate: {
            slots: {
                base: `h-12 lg:h-14 ${field}`
            },
            variants: {
                size: {
                    lg: { base: 'px-3 text-sm lg:text-base', trailing: 'pe-3' }
                }
            },
            defaultVariants: {
                size: 'lg'
            }
        },

        // Other field controls share the same radius and fill (heights stay at their size defaults).
        // Code boxes: six equal boxes spanning the form, same height as the inputs.
        pinInput: {
            slots: {
                root: 'w-full gap-2 lg:gap-3',
                base: field
            },
            variants: {
                size: {
                    xl: { base: 'size-auto h-12 lg:h-14 min-w-0 flex-1 text-base lg:text-lg' }
                }
            }
        },
        textarea: { slots: { base: field } },
        select: { slots: { base: field } },
        selectMenu: { slots: { base: field } },
        inputMenu: { slots: { base: field } },
        inputNumber: { slots: { base: field } },
        inputTags: { slots: { root: field } },

        // Checkbox: 20px box, 8px radius (rounded-sm = 1 x --ui-radius), 2px brand-purple border, purple fill when checked.
        // (The default 16px box with an 8px radius would render as a circle.)
        checkbox: {
            slots: {
                base: 'rounded-sm ring-2 ring-brand-purple'
            },
            variants: {
                color: {
                    primary: { indicator: 'bg-brand-purple' }
                },
                indicator: {
                    start: { wrapper: 'ms-3' }
                },
                size: {
                    xl: { base: 'size-5', icon: 'size-4', container: 'h-5', wrapper: 'text-sm' }
                }
            },
            defaultVariants: {
                size: 'xl'
            }
        },

        // Labels are 12px (14px on desktop) with 8px to the field; forms stack fields 14px apart (gap-3.5); errors sit on the right.
        // (The field margin comes from the `orientation` variant, so it must be overridden there, not on the slot.)
        formField: {
            slots: {
                error: 'text-right'
            },
            variants: {
                orientation: {
                    vertical: { container: 'mt-2' }
                },
                size: {
                    md: { label: 'text-xs/4 lg:text-sm/5' }
                }
            }
        },

        card: {
            slots: {
                root: 'rounded-lg bg-elevated ring ring-default'
            }
        },

        // Every modal: blurred, dimmed backdrop and a fade/scale entrance (Nuxt UI's `transition` variant).
        // Where backdrop-filter is unsupported the backdrop is simply the dark tint (no blur), so it stays readable.
        modal: {
            variants: {
                overlay: {
                    true: { overlay: 'bg-default/80 backdrop-blur-sm' }
                },
                transition: {
                    true: {
                        overlay: 'motion-reduce:animate-none',
                        content: 'motion-reduce:animate-none'
                    }
                }
            }
        }
    }
})
