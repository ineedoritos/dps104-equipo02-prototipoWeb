import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBordeInferior } from '@/hooks/useBordeInferior';
import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Icono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import type { ModoAcceso, useFormularioAcceso } from '@/features/acceso/hooks/useFormularioAcceso';
import { colores, espaciados, forma, radios, tamanos } from '@/lib/tema';

const TEXTOS: Record<ModoAcceso, { titulo: string; subtitulo: string; primario: string; secundario: string }> = {
  login: {
    titulo: 'Iniciar sesión',
    subtitulo: 'Accede a tus grupos y jornadas.',
    primario: 'Iniciar sesión',
    secundario: 'Crear cuenta',
  },
  registro: {
    titulo: 'Crear cuenta',
    subtitulo: 'Tu asistencia y tus horas quedan guardadas a tu nombre.',
    primario: 'Registrarme',
    secundario: 'Ya tengo una cuenta',
  },
};

export interface FormularioAccesoProps {
  modo: ModoAcceso;
  formulario: ReturnType<typeof useFormularioAcceso>;
}

/** Formulario compartido por Crear cuenta e Iniciar sesion. */
export function FormularioAcceso({ modo, formulario }: FormularioAccesoProps) {
  const bordeInferior = useBordeInferior();
  const textos = TEXTOS[modo];
  const { valores, errores, cambiar } = formulario;

  return (
    <SafeAreaView edges={['top', ...bordeInferior]} style={estilos.pantalla}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={estilos.pantalla}>
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          <View style={estilos.marca}>
            <Texto tono="suave" variante="sobretitulo">
              Registro de actividades
            </Texto>
            <Texto variante="titulo">{textos.titulo}</Texto>
            <Texto tono="suave">{textos.subtitulo}</Texto>
          </View>

          {formulario.errorGeneral ? <Aviso texto={formulario.errorGeneral} tipo="error" /> : null}
          {formulario.avisoGeneral ? <Aviso texto={formulario.avisoGeneral} tipo="info" /> : null}

          <View style={estilos.tarjeta}>
            {modo === 'registro' ? (
              <CampoTexto
                autoCapitalize="words"
                autoComplete="name"
                error={errores.nombre}
                etiqueta="Nombre"
                onChangeText={cambiar('nombre')}
                placeholder="Mariana López"
                value={valores.nombre}
              />
            ) : null}
            <CampoTexto
              autoCapitalize="none"
              autoComplete="email"
              error={errores.correo}
              etiqueta="Correo electrónico"
              keyboardType="email-address"
              onChangeText={cambiar('correo')}
              placeholder="mariana@ejemplo.com"
              value={valores.correo}
            />
            <CampoTexto
              accesorio={
                <Pressable
                  accessibilityLabel={formulario.mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  accessibilityRole="button"
                  hitSlop={4}
                  onPress={formulario.alternarContrasena}
                  style={estilos.botonVer}
                >
                  <Icono color={forma.muted} nombre={formulario.mostrarContrasena ? 'ocultar' : 'ver'} />
                </Pressable>
              }
              autoCapitalize="none"
              autoComplete={modo === 'registro' ? 'new-password' : 'password'}
              error={errores.contrasena}
              etiqueta="Contraseña"
              onChangeText={cambiar('contrasena')}
              onSubmitEditing={formulario.enviar}
              placeholder="Mínimo 6 caracteres"
              returnKeyType="go"
              secureTextEntry={!formulario.mostrarContrasena}
              value={valores.contrasena}
            />
            <View style={estilos.acciones}>
              <Boton cargando={formulario.enviando} onPress={formulario.enviar} titulo={textos.primario} />
              <Boton
                deshabilitado={formulario.enviando}
                onPress={formulario.irAlOtroModo}
                titulo={textos.secundario}
                variante="secundario"
              />
              {__DEV__ && modo === 'login' ? (
                <>
                  <Boton onPress={formulario.usarCuentaDemo} tamano="sm" titulo="Usar cuenta de prueba" variante="fantasma" />
                  <Boton
                    onPress={formulario.usarCuentaParticipante}
                    tamano="sm"
                    titulo="Usar cuenta de participante"
                    variante="fantasma"
                  />
                </>
              ) : null}
              {__DEV__ && modo === 'registro' ? (
                <Boton
                  onPress={formulario.completarRegistroEjemplo}
                  tamano="sm"
                  titulo="Completar datos de ejemplo"
                  variante="fantasma"
                />
              ) : null}
            </View>
          </View>

          <Texto centrado tono="suave" variante="leyenda">
            Hay un solo tipo de cuenta. Tu rol depende de cada grupo.
          </Texto>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    backgroundColor: colores.papel,
    flex: 1,
  },
  contenido: {
    flexGrow: 1,
    gap: espaciados.xl,
    justifyContent: 'center',
    padding: espaciados.lg,
  },
  marca: {
    gap: espaciados.sm,
  },
  tarjeta: {
    backgroundColor: forma.paper,
    borderRadius: radios.superficie,
    gap: espaciados.md,
    padding: espaciados.tonal,
  },
  botonVer: {
    alignItems: 'center',
    height: tamanos.objetivo,
    justifyContent: 'center',
    width: tamanos.objetivo,
  },
  acciones: {
    gap: espaciados.sm,
  },
});
