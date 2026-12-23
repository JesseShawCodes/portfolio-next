import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

const mockFetchGitHubData = jest.fn();

jest.mock('../services/fetchGitHubData', () => ({
  fetchGitHubData: (...args) => mockFetchGitHubData(...args),
}));

import Repo from '../components/Repo';

const mockRepo = {
  name: 'test-repo',
  pinned: true,
  url: 'https://github.com/test/test-repo',
  language: 'JavaScript',
  description: 'A test repository',
  topics: ['react', 'jest'],
  createdAt: '2024-03-15T12:00:00Z',
};

const mockCommits = [
  {
    sha: '1234567890abcdef',
    html_url: 'https://github.com/test/test-repo/commit/1234567890abcdef',
    commit: {
      author: { date: '2025-09-04T12:34:56Z' },
      message: 'Initial commit',
    },
  },
];

const mockPassingRun = {
  workflow_runs: [
    {
      name: 'CI',
      status: 'completed',
      conclusion: 'success',
      html_url: 'https://github.com/test/test-repo/actions/runs/1',
      updated_at: '2025-09-04T12:34:56Z',
    },
  ],
};

function mockGithubResponses({
  commits = mockCommits,
  actions = mockPassingRun,
} = {}) {
  mockFetchGitHubData.mockImplementation((url) => {
    if (url.includes('/actions/runs')) {
      return Promise.resolve(actions);
    }
    return Promise.resolve(commits);
  });
}

describe('Repo component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGithubResponses();
  });

  it('renders repository information', async () => {
    render(<Repo repo={mockRepo} githubUsername="test" />);

    expect(screen.getByText('test-repo')).toBeInTheDocument();
    expect(screen.getByText('Repo')).toHaveAttribute('href', 'https://github.com/test/test-repo');
    expect(screen.getByText(/Created/)).toBeInTheDocument();
    expect(screen.getByText(/March 15, 2024/)).toBeInTheDocument();
    expect(screen.getByText('Language:')).toBeInTheDocument();
    expect(screen.getByText('JavaScript')).toBeInTheDocument();
    expect(screen.getByText('A test repository')).toBeInTheDocument();
    expect(screen.getByText('Technologies Used:')).toBeInTheDocument();
    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('jest')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Initial commit')).toBeInTheDocument();
    });
  });

  it('fetches and displays commits from GitHub', async () => {
    render(<Repo repo={mockRepo} githubUsername="test" />);

    expect(screen.getByText('Loading commits...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Recent Commits:')).toBeInTheDocument();
      expect(screen.getByText('123456')).toBeInTheDocument();
      expect(screen.getByText('Initial commit')).toBeInTheDocument();
    });

    expect(mockFetchGitHubData).toHaveBeenCalledWith(
      'https://api.github.com/repos/test/test-repo/commits?per_page=3'
    );
  });

  it('fetches and displays Actions status from GitHub', async () => {
    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'CI: Passing' })).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: 'CI: Passing' })).toHaveAttribute(
      'href',
      'https://github.com/test/test-repo/actions/runs/1'
    );
    expect(mockFetchGitHubData).toHaveBeenCalledWith(
      'https://api.github.com/repos/test/test-repo/actions/runs?per_page=1'
    );
  });

  it('shows failing Actions status', async () => {
    mockGithubResponses({
      actions: {
        workflow_runs: [
          {
            name: 'CI',
            status: 'completed',
            conclusion: 'failure',
            html_url: 'https://github.com/test/test-repo/actions/runs/2',
            updated_at: '2025-09-04T12:34:56Z',
          },
        ],
      },
    });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'CI: Failing' })).toBeInTheDocument();
    });
  });

  it('shows running Actions status when not completed', async () => {
    mockGithubResponses({
      actions: {
        workflow_runs: [
          {
            name: 'CI',
            status: 'in_progress',
            conclusion: null,
            html_url: 'https://github.com/test/test-repo/actions/runs/3',
            updated_at: '2025-09-04T12:34:56Z',
          },
        ],
      },
    });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'CI: Running' })).toBeInTheDocument();
    });
  });

  it('polls Actions status while a workflow is running', async () => {
    jest.useFakeTimers();

    let actionsCallCount = 0;
    mockFetchGitHubData.mockImplementation((url) => {
      if (url.includes('/actions/runs')) {
        actionsCallCount += 1;
        if (actionsCallCount === 1) {
          return Promise.resolve({
            workflow_runs: [
              {
                name: 'CI',
                status: 'in_progress',
                conclusion: null,
                html_url: 'https://github.com/test/test-repo/actions/runs/3',
                updated_at: '2025-09-04T12:34:56Z',
              },
            ],
          });
        }
        return Promise.resolve(mockPassingRun);
      }
      return Promise.resolve(mockCommits);
    });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'CI: Running' })).toBeInTheDocument();
    });

    expect(actionsCallCount).toBe(1);

    await act(async () => {
      jest.advanceTimersByTime(5000);
    });

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'CI: Passing' })).toBeInTheDocument();
    });

    expect(actionsCallCount).toBe(2);

    await act(async () => {
      jest.advanceTimersByTime(10000);
    });

    expect(actionsCallCount).toBe(2);

    jest.useRealTimers();
  });

  it('hides Actions status when no workflow runs exist', async () => {
    mockGithubResponses({ actions: { workflow_runs: [] } });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.queryByText('Loading commits...')).not.toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: /Passing|Failing|Running/ })).not.toBeInTheDocument();
  });

  it('still shows commits when Actions fetch fails', async () => {
    mockFetchGitHubData.mockImplementation((url) => {
      if (url.includes('/actions/runs')) {
        return Promise.reject(new Error('GITHUB API ERROR'));
      }
      return Promise.resolve(mockCommits);
    });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.getByText('Initial commit')).toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: /Passing/ })).not.toBeInTheDocument();
  });

  it('shortens multiline commit messages until expanded', async () => {
    const fullMessage = 'Subject line\n\n* Bullet one\n* Bullet two';

    mockGithubResponses({
      commits: [
        {
          sha: 'abcdef1234567890',
          html_url: 'https://github.com/test/test-repo/commit/abcdef1234567890',
          commit: {
            author: { date: '2025-09-04T12:34:56Z' },
            message: fullMessage,
          },
        },
      ],
    });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.getByText('Subject line')).toBeInTheDocument();
    });

    expect(screen.queryByText(/\* Bullet one/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show more' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));

    const message = screen.getByText((_, element) =>
      element?.textContent === fullMessage
    );
    expect(message).toHaveStyle({ whiteSpace: 'pre-wrap' });
    expect(screen.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
  });

  it('hides commits section when fetch returns no commits', async () => {
    mockGithubResponses({ commits: [] });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.queryByText('Loading commits...')).not.toBeInTheDocument();
    });

    expect(screen.queryByText('Recent Commits:')).not.toBeInTheDocument();
  });

  it('skips commit fetch when githubUsername is missing', async () => {
    render(<Repo repo={mockRepo} />);

    await waitFor(() => {
      expect(screen.queryByText('Loading commits...')).not.toBeInTheDocument();
    });

    expect(mockFetchGitHubData).not.toHaveBeenCalled();
    expect(screen.queryByText('Recent Commits:')).not.toBeInTheDocument();
  });

  it('skips commit fetch when repo name is missing', async () => {
    render(
      <Repo
        repo={{
          pinned: false,
          url: 'https://github.com/test/unnamed',
        }}
        githubUsername="test"
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading commits...')).not.toBeInTheDocument();
    });

    expect(mockFetchGitHubData).not.toHaveBeenCalled();
    expect(screen.queryByText('Recent Commits:')).not.toBeInTheDocument();
  });

  it('hides commits section when commit fetch fails', async () => {
    mockFetchGitHubData.mockImplementation((url) => {
      if (url.includes('/actions/runs')) {
        return Promise.resolve(mockPassingRun);
      }
      return Promise.reject(new Error('GITHUB API ERROR'));
    });

    render(<Repo repo={mockRepo} githubUsername="test" />);

    await waitFor(() => {
      expect(screen.queryByText('Loading commits...')).not.toBeInTheDocument();
    });

    expect(screen.queryByText('Recent Commits:')).not.toBeInTheDocument();
  });

  it('hides optional sections when language, description, topics, and createdAt are missing', async () => {
    mockGithubResponses({ commits: [], actions: { workflow_runs: [] } });

    render(
      <Repo
        repo={{
          name: 'minimal-repo',
          pinned: false,
          url: 'https://github.com/test/minimal-repo',
        }}
        githubUsername="test"
      />
    );

    expect(screen.getByText('minimal-repo')).toBeInTheDocument();
    expect(screen.queryByText(/Created/)).not.toBeInTheDocument();
    expect(screen.queryByText('Language:')).not.toBeInTheDocument();
    expect(screen.queryByText('Technologies Used:')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText('Loading commits...')).not.toBeInTheDocument();
    });

    expect(screen.queryByText('Recent Commits:')).not.toBeInTheDocument();
  });
});
