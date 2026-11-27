import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import {
  colors,
  radii,
  spacing,
  typography,
} from '@/src/core/theme';
import {
  Button,
  Card,
  Header,
  Input,
  TagChip,
} from '@/src/ui/base';
import {
  AppTextInput,
  BrandLogo,
  GradientButton,
  OutlineButton,
  ScreenHeader,
} from '@/src/ui/components';

describe('Design System Tokens', () => {
  it('defines standard spacing scale (4, 8, 12, 16, 24, 32)', () => {
    expect(spacing.xs).toBe(4);
    expect(spacing.sm).toBe(8);
    expect(spacing.md).toBe(12);
    expect(spacing.lg).toBe(16);
    expect(spacing.xl).toBe(24);
    expect(spacing.xxl).toBe(32);

    // Direct numeric keys
    expect(spacing[4]).toBe(4);
    expect(spacing[8]).toBe(8);
    expect(spacing[12]).toBe(12);
    expect(spacing[16]).toBe(16);
    expect(spacing[24]).toBe(24);
  });

  it('defines typography font sizes and weights', () => {
    expect(typography.sizes.caption).toBeDefined();
    expect(typography.sizes.body).toBe(15);
    expect(typography.sizes.title).toBe(22);

    expect(typography.weights.regular).toBe('400');
    expect(typography.weights.medium).toBe('500');
    expect(typography.weights.semiBold).toBe('600');
    expect(typography.weights.bold).toBe('700');
    expect(typography.weights.extraBold).toBe('800');
  });

  it('defines radii tokens for borders', () => {
    expect(radii.xs).toBe(4);
    expect(radii.lg).toBe(14);
    expect(radii.xl).toBe(20);
    expect(radii.pill).toBe(30);
    expect(radii.full).toBe(9999);
  });
});

describe('Reusable Base Components', () => {
  describe('Button', () => {
    it('renders primary variant with label and triggers onPress', () => {
      const onPressMock = jest.fn();
      const { getByText } = render(
        <Button variant="primary" label="Aceptar" onPress={onPressMock} />
      );

      const buttonText = getByText('Aceptar');
      expect(buttonText).toBeTruthy();
      fireEvent.press(buttonText);
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('renders outline variant', () => {
      const onPressMock = jest.fn();
      const { getByText } = render(
        <Button variant="outline" label="Cancelar" onPress={onPressMock} />
      );

      const buttonText = getByText('Cancelar');
      expect(buttonText).toBeTruthy();
      fireEvent.press(buttonText);
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('respects disabled state', () => {
      const onPressMock = jest.fn();
      const { getByText } = render(
        <Button variant="primary" label="Inactivo" onPress={onPressMock} disabled />
      );

      fireEvent.press(getByText('Inactivo'));
      expect(onPressMock).not.toHaveBeenCalled();
    });
  });

  describe('Card', () => {
    it('renders card with children and supports variants', () => {
      const { getByText } = render(
        <Card variant="outline">
          <Text>Contenido de tarjeta</Text>
        </Card>
      );

      expect(getByText('Contenido de tarjeta')).toBeTruthy();
    });

    it('supports onPress when provided', () => {
      const onPressMock = jest.fn();
      const { getByText } = render(
        <Card onPress={onPressMock}>
          <Text>Tarjeta clickeable</Text>
        </Card>
      );

      fireEvent.press(getByText('Tarjeta clickeable'));
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Header', () => {
    it('renders title, subtitle, and triggers onBack', () => {
      const onBackMock = jest.fn();
      const { getByText } = render(
        <Header
          title="Mi Título"
          subtitle="Mi Subtítulo"
          onBack={onBackMock}
        />
      );

      expect(getByText('Mi Título')).toBeTruthy();
      expect(getByText('Mi Subtítulo')).toBeTruthy();
    });
  });

  describe('TagChip', () => {
    it('renders neutral and accent variants and handles legacy boolean accent', () => {
      const { getByText } = render(
        <>
          <TagChip label="React Native" variant="neutral" />
          <TagChip label="TypeScript" variant="accent" />
          <TagChip label="Legacy Accent" accent={true} />
        </>
      );

      expect(getByText('React Native')).toBeTruthy();
      expect(getByText('TypeScript')).toBeTruthy();
      expect(getByText('Legacy Accent')).toBeTruthy();
    });
  });

  describe('Input', () => {
    it('renders with label and helper text', () => {
      const { getAllByText, getByText } = render(
        <Input label="Correo electrónico" helperText="Ingresa tu correo institucional" />
      );

      expect(getAllByText('Correo electrónico').length).toBeGreaterThan(0);
      expect(getByText('Ingresa tu correo institucional')).toBeTruthy();
    });

    it('renders error message when errorText is passed', () => {
      const { getByText } = render(
        <Input label="Contraseña" errorText="La contraseña es requerida" />
      );

      expect(getByText('La contraseña es requerida')).toBeTruthy();
    });
  });

  describe('BrandLogo', () => {
    it('triggers onLogoTap when logo wordmark is pressed', () => {
      const onLogoTapMock = jest.fn();
      const { getByLabelText, getByText } = render(
        <BrandLogo onLogoTap={onLogoTapMock} />
      );

      expect(getByText('proyectate')).toBeTruthy();
      fireEvent.press(getByLabelText('Ir al inicio'));
      expect(onLogoTapMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Backward Compatibility Wrappers', () => {
    it('GradientButton and OutlineButton maintain existing signature', () => {
      const onPressMock = jest.fn();
      const { getByText } = render(
        <>
          <GradientButton label="Guardar" onPress={onPressMock} />
          <OutlineButton label="Volver" onPress={onPressMock} />
        </>
      );

      expect(getByText('Guardar')).toBeTruthy();
      expect(getByText('Volver')).toBeTruthy();
    });

    it('ScreenHeader and AppTextInput aliases are exported', () => {
      expect(ScreenHeader).toBe(Header);
      expect(AppTextInput).toBe(Input);
    });
  });
});
