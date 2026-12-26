import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { FilmsController } from './films.controller';
import { FilmsService } from './films.service';

describe('FilmsController', () => {
  let controller: FilmsController;
  const service = {
    getFilms: jest.fn<ReturnType<FilmsService['getFilms']>, []>(),
    getSchedule: jest.fn<ReturnType<FilmsService['getSchedule']>, [string]>(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [FilmsController],
      providers: [{ provide: FilmsService, useValue: service }],
    }).compile();
    controller = module.get(FilmsController);
  });

  it('возвращает список фильмов сервиса', async () => {
    const result = { total: 0, items: [] };
    service.getFilms.mockResolvedValue(result);
    await expect(controller.getFilms()).resolves.toEqual(result);
    expect(service.getFilms).toHaveBeenCalledTimes(1);
  });

  it('передаёт идентификатор фильма и возвращает расписание', async () => {
    const result = { total: 0, items: [] };
    service.getSchedule.mockResolvedValue(result);
    await expect(controller.getSchedule('film-id')).resolves.toEqual(result);
    expect(service.getSchedule).toHaveBeenCalledWith('film-id');
  });

  it('передаёт ошибку отсутствующего фильма', async () => {
    service.getSchedule.mockRejectedValue(
      new NotFoundException('Фильм не найден'),
    );
    await expect(controller.getSchedule('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('передаёт ошибку получения списка фильмов', async () => {
    service.getFilms.mockRejectedValue(new Error('Database unavailable'));
    await expect(controller.getFilms()).rejects.toThrow('Database unavailable');
  });
});
