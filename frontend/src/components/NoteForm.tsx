import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import apiService from '../services/api.ts';
import toast from 'react-hot-toast';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

interface NoteFormData {
  title: string;
  content: string;
  is_public: boolean;
}

const NoteForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<NoteFormData>();

  const isEditing = !!id;

  useEffect(() => {
    if (isEditing) {
      setInitialLoading(true);
      apiService.getNote(parseInt(id))
        .then((note) => {
          setValue('title', note.title);
          setValue('content', note.content);
          setValue('is_public', note.is_public);
        })
        .catch((error) => {
          toast.error('메모를 불러오는데 실패했습니다.');
          navigate('/dashboard');
        })
        .finally(() => {
          setInitialLoading(false);
        });
    }
  }, [id, setValue, navigate, isEditing]);

  const onSubmit = async (data: NoteFormData) => {
    setIsLoading(true);
    try {
      if (isEditing) {
        await apiService.updateNote(parseInt(id), data);
        toast.success('메모가 수정되었습니다.');
      } else {
        await apiService.createNote(data);
        toast.success('메모가 생성되었습니다.');
      }
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || '메모 저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="h-5 w-5 mr-2" />
          돌아가기
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          {isEditing ? '메모 수정' : '새 메모 작성'}
        </h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              제목
            </label>
            <input
              {...register('title', {
                required: '제목을 입력해주세요',
                maxLength: {
                  value: 100,
                  message: '제목은 100자 이하여야 합니다',
                },
              })}
              id="title"
              type="text"
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                errors.title ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="메모 제목을 입력하세요"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
              내용
            </label>
            <textarea
              {...register('content', {
                required: '내용을 입력해주세요',
                maxLength: {
                  value: 10000,
                  message: '내용은 10,000자 이하여야 합니다',
                },
              })}
              id="content"
              rows={10}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                errors.content ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="메모 내용을 입력하세요"
            />
            {errors.content && (
              <p className="mt-1 text-sm text-red-600">{errors.content.message}</p>
            )}
          </div>

          <div className="flex items-center">
            <input
              {...register('is_public')}
              id="is_public"
              type="checkbox"
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="is_public" className="ml-2 block text-sm text-gray-900">
              공개 메모로 설정
            </label>
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '저장 중...' : (isEditing ? '수정' : '저장')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NoteForm;
