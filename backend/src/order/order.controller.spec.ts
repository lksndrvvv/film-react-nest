import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/order.dto';

describe('OrderController', () => {
  let controller: OrderController;
  const service = {
    createOrder: jest.fn<
      ReturnType<OrderService['createOrder']>,
      [CreateOrderDto]
    >(),
  };
  const order: CreateOrderDto = {
    email: 'test@example.com',
    phone: '+79991234567',
    tickets: [{ film: 'film-id', session: 'session-id', row: 1, seat: 2 }],
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: service }],
    }).compile();
    controller = module.get(OrderController);
  });

  it('передаёт заказ сервису и возвращает подтверждённые билеты', async () => {
    const result = {
      total: 1,
      items: [
        {
          ...order.tickets[0],
          id: 'ticket-id',
          daytime: '2026-12-01T10:00:00.000Z',
          price: 350,
        },
      ],
    };
    service.createOrder.mockResolvedValue(result);
    await expect(controller.createOrder(order)).resolves.toEqual(result);
    expect(service.createOrder).toHaveBeenCalledTimes(1);
    expect(service.createOrder).toHaveBeenCalledWith(order);
  });

  it('передаёт ошибку некорректного заказа', async () => {
    service.createOrder.mockRejectedValue(
      new BadRequestException('Некорректные данные заказа'),
    );
    await expect(
      controller.createOrder({ ...order, tickets: [] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('передаёт ошибку уже занятого места', async () => {
    service.createOrder.mockRejectedValue(
      new BadRequestException('Это место уже забронировано'),
    );
    await expect(controller.createOrder(order)).rejects.toThrow(
      'Это место уже забронировано',
    );
  });
});
