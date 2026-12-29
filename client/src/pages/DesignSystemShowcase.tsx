import { useState } from 'react';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import Select from '@/components/ui/Select';
import Checkbox from '@/components/ui/Checkbox';
import Radio from '@/components/ui/Radio';
import Badge from '@/components/ui/Badge';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/Card';
import Avatar from '@/components/ui/Avatar';
import Spinner from '@/components/ui/Spinner';
import Divider from '@/components/ui/Divider';
import Modal from '@/components/ui/Modal';
import Dropdown, { DropdownItem, DropdownDivider } from '@/components/ui/Dropdown';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState, { LoadingState } from '@/components/ui/ErrorState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

export default function DesignSystemShowcase() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const { showToast } = useToast();

  return (
    <div className="min-h-screen bg-bg-primary py-12">
      <div className="container-page max-w-6xl">
        <div className="mb-12">
          <h1 className="heading-page mb-2">Blind Chess Design System</h1>
          <p className="body-base text-text-secondary">
            Component library and design tokens for the Blind Chess platform
          </p>
        </div>

        {/* Color Palette */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Color Palette</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <ColorSwatch color="#101113" label="BG Primary" />
            <ColorSwatch color="#181A1D" label="BG Secondary" />
            <ColorSwatch color="#22252A" label="BG Tertiary" />
            <ColorSwatch color="#F3F0E9" label="Text Primary" />
            <ColorSwatch color="#92969E" label="Text Secondary" />
            <ColorSwatch color="#C69A62" label="Accent" />
            <ColorSwatch color="#6DBB91" label="Success" />
            <ColorSwatch color="#D66F70" label="Error" />
            <ColorSwatch color="#D9AD65" label="Warning" />
            <ColorSwatch color="#34373D" label="Border" />
          </div>
        </section>

        {/* Typography */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Typography</h2>
          <Card>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="caption mb-1">Display</p>
                  <h1 className="heading-display">Blind Chess Platform</h1>
                </div>
                <Divider />
                <div>
                  <p className="caption mb-1">Page Heading</p>
                  <h2 className="heading-page">Welcome to the Game</h2>
                </div>
                <Divider />
                <div>
                  <p className="caption mb-1">Section Heading</p>
                  <h3 className="heading-section">Recent Matches</h3>
                </div>
                <Divider />
                <div>
                  <p className="caption mb-1">Body Large</p>
                  <p className="body-large">
                    Voice-first multiplayer chess with eye-cover verification
                  </p>
                </div>
                <Divider />
                <div>
                  <p className="caption mb-1">Body Base</p>
                  <p className="body-base">Play chess using spoken commands</p>
                </div>
                <Divider />
                <div>
                  <p className="caption mb-1">Body Small</p>
                  <p className="body-small">Last active 5 minutes ago</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Buttons */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Buttons</h2>
          <Card>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <p className="body-small text-text-secondary mb-3">Variants</p>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="primary">Primary</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="danger">Danger</Button>
                  </div>
                </div>
                <Divider />
                <div>
                  <p className="body-small text-text-secondary mb-3">Sizes</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button size="sm">Small</Button>
                    <Button size="md">Medium</Button>
                    <Button size="lg">Large</Button>
                  </div>
                </div>
                <Divider />
                <div>
                  <p className="body-small text-text-secondary mb-3">States</p>
                  <div className="flex flex-wrap gap-3">
                    <Button loading>Loading</Button>
                    <Button disabled>Disabled</Button>
                    <Button fullWidth>Full Width</Button>
                  </div>
                </div>
                <Divider />
                <div>
                  <p className="body-small text-text-secondary mb-3">Icon Buttons</p>
                  <div className="flex flex-wrap gap-3">
                    <IconButton variant="primary" aria-label="Settings">
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </IconButton>
                    <IconButton variant="secondary" aria-label="Notifications">
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                        />
                      </svg>
                    </IconButton>
                    <IconButton variant="ghost" aria-label="Menu">
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 6h16M4 12h16M4 18h16"
                        />
                      </svg>
                    </IconButton>
                    <IconButton variant="danger" aria-label="Delete">
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </IconButton>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Form Inputs */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Form Inputs</h2>
          <Card>
            <CardContent>
              <div className="space-y-6 max-w-md">
                <Input label="Username" placeholder="Enter your username" fullWidth />
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  helperText="We'll never share your email"
                  fullWidth
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter password"
                  required
                  fullWidth
                />
                <Input
                  label="Error State"
                  error="This field is required"
                  fullWidth
                />
                <Textarea
                  label="Message"
                  placeholder="Type your message here..."
                  fullWidth
                />
                <Select
                  label="Game Mode"
                  options={[
                    { value: 'standard', label: 'Standard' },
                    { value: 'rapid', label: 'Rapid' },
                    { value: 'blitz', label: 'Blitz' },
                  ]}
                  fullWidth
                />
                <div>
                  <Checkbox label="Remember me" />
                  <Checkbox label="Disabled" disabled />
                </div>
                <div className="space-y-2">
                  <Radio name="difficulty" label="Easy" />
                  <Radio name="difficulty" label="Medium" />
                  <Radio name="difficulty" label="Hard" />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Badges */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Badges</h2>
          <Card>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Badge>Default</Badge>
                <Badge variant="success">Success</Badge>
                <Badge variant="error">Error</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="info">Info</Badge>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Avatars */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Avatars</h2>
          <Card>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar size="sm" fallback="S" />
                <Avatar size="md" fallback="M" />
                <Avatar size="lg" fallback="L" />
                <Avatar size="xl" fallback="XL" />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Cards */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Cards</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Default Card</CardTitle>
                <CardDescription>This is a standard card component</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="body-base text-text-secondary">
                  Card content goes here with any elements you need.
                </p>
              </CardContent>
              <CardFooter>
                <Button size="sm">Action</Button>
              </CardFooter>
            </Card>

            <Card variant="interactive">
              <CardHeader>
                <CardTitle>Interactive Card</CardTitle>
                <CardDescription>Hover over this card to see the effect</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="body-base text-text-secondary">
                  Interactive cards are great for clickable items.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Loading & Spinners */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Loading States</h2>
          <Card>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <p className="body-small text-text-secondary mb-3">Spinners</p>
                  <div className="flex items-center gap-6">
                    <Spinner size="sm" />
                    <Spinner size="md" />
                    <Spinner size="lg" />
                  </div>
                </div>
                <Divider />
                <div>
                  <p className="body-small text-text-secondary mb-3">Skeleton Card</p>
                  <div className="max-w-sm">
                    <SkeletonCard />
                  </div>
                </div>
                <Divider />
                <div>
                  <p className="body-small text-text-secondary mb-3">Loading State</p>
                  <LoadingState message="Loading your data..." />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Modal & Dialogs */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Modal & Dialogs</h2>
          <Card>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setIsModalOpen(true)}>Open Modal</Button>
                <Button onClick={() => setIsConfirmOpen(true)} variant="danger">
                  Open Confirm Dialog
                </Button>
              </div>
            </CardContent>
          </Card>

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Example Modal"
            description="This is a demonstration of the modal component"
            size="md"
          >
            <div className="space-y-4">
              <p className="body-base text-text-secondary">
                Modals are great for capturing user attention and displaying important information
                or forms.
              </p>
              <Input label="Sample Input" placeholder="Type something..." fullWidth />
              <div className="flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => setIsModalOpen(false)}>Save</Button>
              </div>
            </div>
          </Modal>

          <ConfirmDialog
            isOpen={isConfirmOpen}
            onClose={() => setIsConfirmOpen(false)}
            onConfirm={() => {
              showToast('Action confirmed!', 'success');
            }}
            title="Are you sure?"
            description="This action cannot be undone. Please confirm that you want to proceed."
            confirmText="Yes, proceed"
            cancelText="Cancel"
            variant="danger"
          />
        </section>

        {/* Dropdown */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Dropdown</h2>
          <Card>
            <CardContent>
              <Dropdown
                trigger={
                  <Button variant="secondary">
                    Open Dropdown
                    <svg
                      className="ml-2 h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </Button>
                }
              >
                <DropdownItem onClick={() => showToast('Profile clicked', 'info')}>
                  Profile
                </DropdownItem>
                <DropdownItem onClick={() => showToast('Settings clicked', 'info')}>
                  Settings
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem onClick={() => showToast('Logout clicked', 'info')}>
                  Logout
                </DropdownItem>
              </Dropdown>
            </CardContent>
          </Card>
        </section>

        {/* Toast Notifications */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Toast Notifications</h2>
          <Card>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => showToast('This is an info message', 'info')}>
                  Show Info
                </Button>
                <Button onClick={() => showToast('Action completed successfully!', 'success')}>
                  Show Success
                </Button>
                <Button onClick={() => showToast('Something went wrong', 'error')}>
                  Show Error
                </Button>
                <Button onClick={() => showToast('Please be careful!', 'warning')}>
                  Show Warning
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Empty & Error States */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Empty & Error States</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardContent>
                <EmptyState
                  title="No matches found"
                  description="Start a new game to see your match history"
                  icon={
                    <svg
                      className="h-16 w-16"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  }
                  action={<Button>New Game</Button>}
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <ErrorState
                  title="Failed to load"
                  description="Unable to fetch the data. Please try again."
                  action={<Button>Retry</Button>}
                />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Chess Square Foundation */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Chess Square Styles</h2>
          <Card>
            <CardContent>
              <div className="grid grid-cols-4 gap-4 max-w-md">
                <div>
                  <div className="chess-square chess-square-light w-20 h-20 mb-2" />
                  <p className="caption text-center">Light Square</p>
                </div>
                <div>
                  <div className="chess-square chess-square-dark w-20 h-20 mb-2" />
                  <p className="caption text-center">Dark Square</p>
                </div>
                <div>
                  <div className="chess-square chess-square-selected w-20 h-20 mb-2" />
                  <p className="caption text-center">Selected</p>
                </div>
                <div>
                  <div className="chess-square chess-square-last-move w-20 h-20 mb-2" />
                  <p className="caption text-center">Last Move</p>
                </div>
                <div>
                  <div className="chess-square chess-square-light chess-square-legal-move w-20 h-20 mb-2" />
                  <p className="caption text-center">Legal Move</p>
                </div>
                <div>
                  <div className="chess-square chess-square-check w-20 h-20 mb-2" />
                  <p className="caption text-center">Check</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Divider */}
        <section className="mb-16">
          <h2 className="heading-section mb-6">Dividers</h2>
          <Card>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <p className="body-small text-text-secondary mb-3">Horizontal</p>
                  <Divider />
                </div>
                <div>
                  <p className="body-small text-text-secondary mb-3">With Label</p>
                  <Divider label="OR" />
                </div>
                <div>
                  <p className="body-small text-text-secondary mb-3">Vertical</p>
                  <div className="flex items-center gap-4 h-20">
                    <span>Left</span>
                    <Divider orientation="vertical" />
                    <span>Right</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

function ColorSwatch({ color, label }: { color: string; label: string }) {
  return (
    <div>
      <div
        className="h-20 rounded-lg border border-border-primary mb-2"
        style={{ backgroundColor: color }}
      />
      <p className="body-small text-text-primary">{label}</p>
      <p className="caption">{color}</p>
    </div>
  );
}
