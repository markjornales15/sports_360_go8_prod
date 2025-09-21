# Court Rental Booking App Design Guidelines

## Design Approach
**Utility-Focused Design System Approach** - This application prioritizes efficiency, data clarity, and quick information processing for booking management. Using **Material Design** principles for clean data presentation and intuitive form interactions.

## Core Design Elements

### Color Palette
**Light Mode:**
- Background: 0 0% 100% (white)
- Surface: 0 0% 98% (light gray)
- Primary: 210 100% 50% (blue)
- Text: 0 0% 13% (dark gray)

**Dark Mode:**
- Background: 220 13% 9% (dark blue-gray)
- Surface: 220 13% 15% (lighter dark)
- Primary: 210 100% 60% (lighter blue)
- Text: 0 0% 95% (light gray)

**Rental Type Color Coding:**
- Court Rental: 142 69% 58% (green)
- Beginners Clinic: 45 93% 58% (orange)
- Private Coaching: 262 83% 58% (purple)
- Open Play: 200 98% 58% (cyan)

### Typography
- **Font Family:** Inter (Google Fonts)
- **Headers:** 600 weight, various sizes (text-lg to text-2xl)
- **Body:** 400 weight, text-sm to text-base
- **Calendar cells:** 500 weight, text-xs for compact display

### Layout System
**Spacing Units:** Tailwind units of 2, 4, 6, and 8
- **Margins:** m-4, m-6, m-8
- **Padding:** p-2, p-4, p-6
- **Gaps:** gap-4, gap-6

### Component Library

**Calendar Grid:**
- Fixed header row with court numbers (C1-C6)
- Fixed left column with hourly time slots (7:00-8:00, 8:00-9:00, etc.)
- Booking cells with rental type background colors at 20% opacity
- Cell content: Rental type name and renter name in bold
- Hover states with subtle border highlights

**Booking Form:**
- Card-based layout with grouped sections
- Multi-select court chips with checkboxes
- Time pickers with validation preventing invalid end times
- Auto-calculating total hours field
- Payment status badges with color indicators
- Expandable notes section

**Navigation:**
- Clean header with app title and key actions
- Date navigation controls (previous/next day/week)
- Quick filters for rental types and payment status

**Data Display:**
- Booking summary cards with key information
- Status indicators using consistent color system
- Responsive table layouts for booking lists

### Animations
**Minimal and Purposeful:**
- Subtle fade-in for booking form validation messages
- Smooth color transitions on booking cell hover states
- Loading states for calendar data fetching

## Key Design Principles
1. **Information Density:** Calendar cells must show maximum information at a glance
2. **Color Consistency:** Rental types maintain consistent colors across all views
3. **Form Efficiency:** Streamlined booking process with logical field grouping
4. **Responsive Layout:** Calendar adapts to screen size while maintaining readability
5. **Data Clarity:** Clear visual hierarchy for booking details and payment status

## Accessibility
- High contrast ratios for all text
- Keyboard navigation for calendar grid
- Screen reader labels for color-coded elements
- Focus indicators on all interactive elements
- Consistent dark mode implementation across forms and calendar