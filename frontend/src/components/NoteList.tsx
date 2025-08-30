import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Note } from '../types/index.ts';
import apiService from '../services/api.ts';
import toast from 'react-hot-toast';
import { PlusIcon, PencilIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline';

const NoteList: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState(''); // 실제 입력값
  const [showArchived, setShowArchived] = useState(false);

  // 검색 실행 함수
  const executeSearch = () => {
    console.log('Executing search with:', searchInput);
    setSearchTerm(searchInput);
  };

  // 엔터키 처리
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      console.log('Enter key pressed, executing search');
      executeSearch();
    }
  };

  const fetchNotes = async () => {
    try {
      setLoading(true);
      console.log('Fetching notes with search term:', searchTerm);
      const response = await apiService.getNotes(
        currentPage,
        10,
        searchTerm,
        showArchived
      );
      console.log('Notes response:', response);
      setNotes(response.notes);
      setTotalPages(Math.ceil(response.total / 10));
    } catch (error) {
      console.error('Error fetching notes:', error);
      toast.error('메모를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [currentPage, searchTerm, showArchived]);

  const handleDelete = async (noteId: number) => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      try {
        await apiService.deleteNote(noteId);
        toast.success('메모가 삭제되었습니다.');
        fetchNotes();
      } catch (error) {
        toast.error('메모 삭제에 실패했습니다.');
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">내 메모</h2>
        <Link
          to="/notes/new"
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          새 메모
        </Link>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex gap-4 mb-4">
        <div className="flex-1">
          <label htmlFor="search-input" className="block text-sm font-medium text-gray-700 mb-1">
            메모 검색
          </label>
          <div className="relative">
            <input
              id="search-input"
              type="text"
              placeholder="제목이나 내용으로 검색... (엔터키 또는 검색 버튼 클릭)"
              value={searchInput}
              onChange={(e) => {
                console.log('Search input changed:', e.target.value);
                setSearchInput(e.target.value);
              }}
              onKeyPress={handleKeyPress}
              className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            <button
              type="button"
              onClick={() => {
                console.log('Search button clicked');
                executeSearch();
              }}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              🔍
            </button>
          </div>
        </div>
        <div className="flex items-end">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="mr-2"
            />
            보관된 메모
          </label>
        </div>
      </div>

      {/* 메모 목록 */}
      {notes.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">메모가 없습니다.</p>
          <Link
            to="/notes/new"
            className="mt-2 inline-flex items-center text-primary-600 hover:text-primary-500"
          >
            <PlusIcon className="h-4 w-4 mr-1" />
            첫 번째 메모를 작성해보세요
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <div
              key={note.id}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                  {note.title}
                </h3>
                <div className="flex space-x-2">
                  <Link
                    to={`/notes/${note.id}`}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <EyeIcon className="h-5 w-5" />
                  </Link>
                  <Link
                    to={`/notes/${note.id}/edit`}
                    className="text-gray-400 hover:text-blue-600"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </Link>
                  <button
                    onClick={() => handleDelete(note.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
              
              {note.content && (
                <p className="text-gray-600 text-sm line-clamp-3 mb-4">
                  {note.content}
                </p>
              )}
              
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>{formatDate(note.created_at)}</span>
                <div className="flex space-x-2">
                  {note.is_public && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded">
                      공개
                    </span>
                  )}
                  {note.is_archived && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded">
                      보관됨
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex justify-center space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50"
          >
            이전
          </button>
          <span className="px-3 py-2">
            {currentPage} / {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50"
          >
            다음
          </button>
        </div>
      )}
    </div>
  );
};

export default NoteList;
