import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import CustomerChat from '@/pages/customer/CustomerChat';
vi.mock('@/pages/customer/CustomerChatView', () => ({ default: ({ onBack }: { onBack: () => void }) => <button onClick={onBack}>Conversation back</button> }));
vi.mock('@/components/customer/CustomerLayout', () => ({ default: ({ children }: any) => <>{children}</> }));
vi.mock('@/components/customer/v2/ChatsAgentsV2', () => ({ ChatsV2: ({ onOpen }: any) => <button onClick={() => onOpen('1')}>Open conversation</button> }));
function Address() { const l = useLocation(); return <output aria-label="Address">{l.pathname}{l.search}</output>; }
describe('V2 conversation navigation', () => {
 it('reopens a conversation from its return address and Back clears it', () => {
  render(<MemoryRouter initialEntries={['/customer/chat?version=v2&conversation=1']}><CustomerChat /><Address /></MemoryRouter>);
  fireEvent.click(screen.getByText('Conversation back'));
  expect(screen.getByLabelText('Address')).toHaveTextContent('/customer/chat?version=v2');
  expect(screen.getByText('Open conversation')).toBeInTheDocument();
 });
 it('puts a conversation opened from the list in the address', () => {
  render(<MemoryRouter initialEntries={['/customer/chat?version=v2']}><CustomerChat /><Address /></MemoryRouter>);
  fireEvent.click(screen.getByText('Open conversation'));
  expect(screen.getByLabelText('Address')).toHaveTextContent('conversation=1');
  expect(screen.getByText('Conversation back')).toBeInTheDocument();
 });
});
