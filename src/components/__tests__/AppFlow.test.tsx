import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../App';
import { clearAllDataForTest } from '../../storage/repository';
import { useTaskStore } from '../../stores/useTaskStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useTimerStore } from '../../stores/useTimerStore';

describe('App UI Integration Flow', () => {
  beforeEach(async () => {
    await clearAllDataForTest();
    useTaskStore.setState({
      tasks: [],
      lists: [],
      activeView: { type: 'today' },
      selectedTaskId: null,
      isLoading: true,
      error: null,
    });
    useSettingsStore.setState({
      desktopState: { isDesktop: false, mode: 'full', alwaysOnTop: true },
      isSettingsOpen: false,
    });
    useTimerStore.setState({
      mode: 'work',
      status: 'idle',
      remainingSeconds: 25 * 60,
      endTimestamp: null,
      completedWorkCount: 0,
      linkedTaskId: null,
      sessions: [],
    });
  });

  it('adds a task in Today view, displays it in Calendar, and switches to Mini Note Widget mode', async () => {
    render(<App />);

    const input = await screen.findByPlaceholderText(/Thêm việc cần làm/i);
    fireEvent.change(input, { target: { value: 'Chuẩn bị báo cáo tuần' } });
    fireEvent.submit(input.closest('form')!);

    expect(await screen.findByText('Chuẩn bị báo cáo tuần')).toBeInTheDocument();

    // Switch to Calendar view and verify task chip appears
    fireEvent.click(screen.getByRole('button', { name: /Lịch \(Calendar\)/i }));
    expect(await screen.findByText(/Chuẩn bị báo cáo tuần/)).toBeInTheDocument();

    // Switch to Mini Note Widget mode
    fireEvent.click(screen.getAllByRole('button', { name: /Thu gọn Mini Note/i })[0]);
    await waitFor(() => {
      expect(screen.getByLabelText('Mini Sticky Note To-Do')).toBeInTheDocument();
    });
    expect(screen.getByText('Chuẩn bị báo cáo tuần')).toBeInTheDocument();

    // Expand back to Full App
    fireEvent.click(screen.getByRole('button', { name: /Mở rộng về giao diện đầy đủ/i }));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Thu gọn Mini Note/i }).length).toBeGreaterThan(0);
    });
  });

  it('creates a daily recurring task with subtasks from QuickAdd and keeps it visible under Đã xong hôm nay when checked', async () => {
    render(<App />);

    const titleInput = await screen.findByPlaceholderText(/Thêm việc cần làm/i);
    fireEvent.change(titleInput, { target: { value: 'Routine mỗi ngày' } });

    const recurrenceSelect = screen.getByLabelText('Lặp lại');
    fireEvent.change(recurrenceSelect, { target: { value: 'daily' } });

    fireEvent.click(screen.getByRole('button', { name: /Việc con/i }));
    const subtaskInput = screen.getByLabelText('Thêm việc con');
    fireEvent.change(subtaskInput, { target: { value: 'Uống nước' } });
    fireEvent.click(screen.getByRole('button', { name: /\+ Thêm bước/i }));

    fireEvent.submit(titleInput.closest('form')!);

    expect(await screen.findByText('Routine mỗi ngày')).toBeInTheDocument();
    expect(screen.getByText('Uống nước')).toBeInTheDocument();

    // Check off the daily task -> must remain visible in "Đã xong hôm nay (1)"
    fireEvent.click(screen.getByRole('button', { name: /Đánh dấu hoàn thành Routine mỗi ngày/i }));
    expect(await screen.findByText(/Đã xong hôm nay \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Routine mỗi ngày')).toBeInTheDocument();
  });
});
