"use client";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  Checkbox,
  CheckboxGroup,
  Container,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  Icon,
  IconButton,
  Image,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Skeleton,
  Stack,
  Switch,
  Text,
  Textarea,
  Tooltip,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiEdit2, FiEye, FiTrash2, FiUpload, FiVideo } from "react-icons/fi";
import { MdCampaign } from "react-icons/md";
import { HierarquiaOptions } from "@/data/hierarquia";
import ComunicadoConteudo from "./ComunicadoConteudo";
import type { Comunicado } from "./types";

const MAX_MB = 100;
const ACEITOS =
  "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";

const nomePerfil = (p: string) =>
  HierarquiaOptions.find((h) => h.param === p)?.Label ?? p;

// Coluna date chega como "2026-12-22T00:00:00.000Z": usa só o dia
const dia = (v?: string | null) => (v ? v.slice(0, 10) : "");
const diaBr = (v?: string | null) =>
  v ? v.slice(0, 10).split("-").reverse().join("/") : "";
const hoje = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

/** Situação exibida na lista: desativado, agendado, encerrado ou no ar */
const situacao = (c: Comunicado) => {
  if (!c.ativo) return { texto: "Desativado", cor: "gray" };
  if (c.inicioEm && dia(c.inicioEm) > hoje())
    return { texto: `Agendado · ${diaBr(c.inicioEm)}`, cor: "purple" };
  if (c.fimEm && dia(c.fimEm) < hoje())
    return { texto: "Encerrado", cor: "orange" };
  return { texto: "No ar", cor: "green" };
};

type Agenda = { inicioEm: string; fimEm: string; perfis: string[] };

/** Período e público do comunicado (usado no cadastro e na edição) */
function CamposAgenda({
  valor,
  onChange,
}: {
  valor: Agenda;
  onChange: (v: Agenda) => void;
}) {
  return (
    <Stack spacing={4}>
      <SimpleGrid columns={2} spacing={3}>
        <FormControl>
          <FormLabel>Mostrar a partir de</FormLabel>
          <Input
            type="date"
            value={valor.inicioEm}
            onChange={(e) => onChange({ ...valor, inicioEm: e.target.value })}
          />
          <FormHelperText>Vazio: a partir de agora</FormHelperText>
        </FormControl>
        <FormControl>
          <FormLabel>Mostrar até</FormLabel>
          <Input
            type="date"
            value={valor.fimEm}
            min={valor.inicioEm || undefined}
            onChange={(e) => onChange({ ...valor, fimEm: e.target.value })}
          />
          <FormHelperText>Vazio: sem data para acabar</FormHelperText>
        </FormControl>
      </SimpleGrid>
      <FormControl>
        <FormLabel>Quem vê</FormLabel>
        <CheckboxGroup
          colorScheme="green"
          value={valor.perfis}
          onChange={(v) => onChange({ ...valor, perfis: v as string[] })}
        >
          <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={2}>
            {HierarquiaOptions.map((h) => (
              <Checkbox key={h.param} value={h.param}>
                {h.Label}
              </Checkbox>
            ))}
          </SimpleGrid>
        </CheckboxGroup>
        <FormHelperText>Nenhum marcado: todos os usuários</FormHelperText>
      </FormControl>
    </Stack>
  );
}

const AGENDA_VAZIA: Agenda = { inicioEm: "", fimEm: "", perfis: [] };

const periodoValido = (a: Agenda) =>
  !(a.inicioEm && a.fimEm && a.fimEm < a.inicioEm);

/** Tela do admin: cria, edita, ativa/desativa e exclui comunicados. */
export default function ComunicadosAdmin() {
  const toast = useToast();
  const [lista, setLista] = useState<Comunicado[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [agenda, setAgenda] = useState<Agenda>(AGENDA_VAZIA);
  const [previa, setPrevia] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const inputArquivo = useRef<HTMLInputElement | null>(null);

  const [visualizar, setVisualizar] = useState<Comunicado | null>(null);
  const [editando, setEditando] = useState<Comunicado | null>(null);
  const [edicao, setEdicao] = useState({
    titulo: "",
    descricao: "",
    ...AGENDA_VAZIA,
  });
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [excluir, setExcluir] = useState<Comunicado | null>(null);
  const confirmar = useDisclosure();
  const cancelarRef = useRef<HTMLButtonElement | null>(null);

  const carregar = useCallback(async () => {
    try {
      const resp = await fetch("/api/comunicado", { cache: "no-store" });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.message);
      setLista(data);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar comunicados",
        description: error.message,
        status: "error",
      });
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Libera a prévia local ao trocar de arquivo
  useEffect(() => {
    if (!arquivo) {
      setPrevia(null);
      return;
    }
    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  const escolherArquivo = (file: File | null) => {
    if (file && file.size > MAX_MB * 1024 * 1024) {
      toast({
        title: "Arquivo muito grande",
        description: `O limite é ${MAX_MB} MB.`,
        status: "warning",
      });
      return;
    }
    setArquivo(file);
  };

  const limparForm = () => {
    setTitulo("");
    setDescricao("");
    setArquivo(null);
    setAgenda(AGENDA_VAZIA);
    if (inputArquivo.current) inputArquivo.current.value = "";
  };

  const enviar = async () => {
    if (!arquivo && !titulo.trim() && !descricao.trim()) {
      toast({
        title: "Comunicado vazio",
        description: "Envie uma imagem, um vídeo ou escreva um texto.",
        status: "warning",
      });
      return;
    }
    if (!periodoValido(agenda)) {
      toast({
        title: "Período inválido",
        description: "A data final não pode ser antes da data de início.",
        status: "warning",
      });
      return;
    }
    setEnviando(true);
    try {
      const form = new FormData();
      form.append("titulo", titulo);
      form.append("descricao", descricao);
      form.append("inicioEm", agenda.inicioEm);
      form.append("fimEm", agenda.fimEm);
      form.append("perfis", agenda.perfis.join(","));
      if (arquivo) form.append("file", arquivo);
      const resp = await fetch("/api/comunicado", {
        method: "POST",
        body: form,
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          resp.status === 413
            ? "Arquivo maior que o servidor aceita"
            : Array.isArray(data.message)
              ? data.message.join(", ")
              : data.message || "Erro ao enviar",
        );
      }
      toast({
        title: "Comunicado publicado",
        description:
          agenda.inicioEm && agenda.inicioEm > hoje()
            ? `Começa a aparecer em ${diaBr(agenda.inicioEm)}.`
            : "Os usuários verão ao entrar no sistema.",
        status: "success",
      });
      limparForm();
      carregar();
    } catch (error: any) {
      toast({
        title: "Erro ao publicar",
        description: error.message,
        status: "error",
      });
    } finally {
      setEnviando(false);
    }
  };

  const alternarAtivo = async (c: Comunicado) => {
    const ativo = !c.ativo;
    setLista((l) => l.map((x) => (x.id === c.id ? { ...x, ativo } : x)));
    const resp = await fetch(`/api/comunicado/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ativo }),
    });
    if (!resp.ok) {
      setLista((l) =>
        l.map((x) => (x.id === c.id ? { ...x, ativo: c.ativo } : x)),
      );
      toast({ title: "Não foi possível alterar", status: "error" });
    }
  };

  const abrirEdicao = (c: Comunicado) => {
    setEditando(c);
    setEdicao({
      titulo: c.titulo ?? "",
      descricao: c.descricao ?? "",
      inicioEm: dia(c.inicioEm),
      fimEm: dia(c.fimEm),
      perfis: c.perfis ?? [],
    });
  };

  const salvarEdicao = async () => {
    if (!editando) return;
    if (!periodoValido(edicao)) {
      toast({
        title: "Período inválido",
        description: "A data final não pode ser antes da data de início.",
        status: "warning",
      });
      return;
    }
    setSalvandoEdicao(true);
    try {
      const resp = await fetch(`/api/comunicado/${editando.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edicao),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Erro ao salvar",
        );
      }
      setLista((l) =>
        l.map((x) =>
          x.id === editando.id ? { ...x, ...data, lidos: x.lidos } : x,
        ),
      );
      setEditando(null);
      toast({ title: "Comunicado atualizado", status: "success" });
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        status: "error",
      });
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!excluir) return;
    const resp = await fetch(`/api/comunicado/${excluir.id}`, {
      method: "DELETE",
    });
    confirmar.onClose();
    if (resp.ok) {
      setLista((l) => l.filter((x) => x.id !== excluir.id));
      toast({ title: "Comunicado excluído", status: "success" });
    } else {
      toast({ title: "Não foi possível excluir", status: "error" });
    }
    setExcluir(null);
  };

  const ehVideo = arquivo?.type.startsWith("video/");

  return (
    <Container maxW="container.xl" py={8}>
      <Flex align="center" gap={3} mb={6}>
        <Icon as={MdCampaign} boxSize={9} color="#00713D" />
        <Box>
          <Heading size="lg" color="#023147" _dark={{ color: "white" }}>
            Comunicados
          </Heading>
          <Text color="gray.500">
            Imagem ou vídeo, com ou sem descrição, exibido aos usuários ao
            entrarem no sistema até marcarem como lido.
          </Text>
        </Box>
      </Flex>

      {/* Novo comunicado */}
      <Box
        bg="white"
        _dark={{ bg: "gray.800", borderColor: "gray.700" }}
        borderWidth="1px"
        borderColor="gray.200"
        borderRadius="lg"
        p={{ base: 4, md: 6 }}
        mb={8}
        shadow="sm"
      >
        <Heading size="sm" mb={4}>
          Novo comunicado
        </Heading>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <Stack spacing={4}>
            <FormControl>
              <FormLabel>Título (opcional)</FormLabel>
              <Input
                value={titulo}
                maxLength={150}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: Novidade no SisNato"
              />
            </FormControl>
            <FormControl>
              <FormLabel>Descrição (opcional)</FormLabel>
              <Textarea
                value={descricao}
                maxLength={5000}
                onChange={(e) => setDescricao(e.target.value)}
                rows={5}
                placeholder="Texto exibido abaixo da imagem ou do vídeo"
              />
            </FormControl>
            <FormControl>
              <FormLabel>Imagem ou vídeo</FormLabel>
              <Input
                ref={inputArquivo}
                type="file"
                accept={ACEITOS}
                p={1}
                onChange={(e) => escolherArquivo(e.target.files?.[0] ?? null)}
              />
              <FormHelperText>
                JPG, PNG, WEBP, GIF, MP4, WEBM ou MOV, até {MAX_MB} MB.
              </FormHelperText>
            </FormControl>
            <CamposAgenda valor={agenda} onChange={setAgenda} />
            <HStack>
              <Button
                leftIcon={<FiUpload />}
                colorScheme="green"
                bg="#00713D"
                _hover={{ bg: "#005a31" }}
                onClick={enviar}
                isLoading={enviando}
                loadingText="Enviando"
              >
                Publicar
              </Button>
              <Button
                variant="ghost"
                onClick={limparForm}
                isDisabled={enviando}
              >
                Limpar
              </Button>
            </HStack>
          </Stack>

          {/* Prévia de como o usuário vai ver */}
          <Box
            borderWidth="1px"
            borderStyle="dashed"
            borderRadius="md"
            p={4}
            minH="200px"
          >
            <Text fontSize="xs" color="gray.500" mb={2}>
              Prévia
            </Text>
            {titulo && (
              <Text fontWeight="bold" fontSize="lg" mb={2}>
                {titulo}
              </Text>
            )}
            {previa || descricao ? (
              <ComunicadoConteudo
                comunicado={{
                  midiaTipo: previa ? (ehVideo ? "VIDEO" : "IMAGEM") : null,
                  url: previa,
                  mime: arquivo?.type ?? null,
                  descricao,
                }}
              />
            ) : (
              !titulo && (
                <Text color="gray.400" fontSize="sm">
                  Escolha um arquivo ou escreva um texto.
                </Text>
              )
            )}
          </Box>
        </SimpleGrid>
      </Box>

      {/* Lista */}
      <Heading size="sm" mb={4}>
        Publicados
      </Heading>
      {carregando ? (
        <Stack spacing={3}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} h="96px" borderRadius="lg" />
          ))}
        </Stack>
      ) : lista.length === 0 ? (
        <Text color="gray.500">Nenhum comunicado publicado ainda.</Text>
      ) : (
        <VStack spacing={3} align="stretch">
          {lista.map((c) => (
            <Flex
              key={c.id}
              bg="white"
              _dark={{ bg: "gray.800", borderColor: "gray.700" }}
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="lg"
              p={4}
              gap={4}
              align="center"
              direction={{ base: "column", md: "row" }}
              opacity={c.ativo ? 1 : 0.6}
            >
              <Flex
                w="120px"
                h="72px"
                flexShrink={0}
                bg="gray.100"
                _dark={{ bg: "gray.700" }}
                borderRadius="md"
                overflow="hidden"
                align="center"
                justify="center"
              >
                {c.midiaTipo === "IMAGEM" && c.url ? (
                  <Image
                    src={c.url}
                    alt=""
                    w="full"
                    h="full"
                    objectFit="cover"
                  />
                ) : c.midiaTipo === "VIDEO" ? (
                  <Icon as={FiVideo} boxSize={8} color="gray.500" />
                ) : (
                  <Icon as={MdCampaign} boxSize={8} color="gray.500" />
                )}
              </Flex>

              <Box flex={1} minW={0}>
                <Flex align="center" gap={2} wrap="wrap">
                  <Text fontWeight="bold" noOfLines={1}>
                    {c.titulo || "(sem título)"}
                  </Text>
                  <Badge colorScheme={situacao(c).cor}>
                    {situacao(c).texto}
                  </Badge>
                </Flex>
                {c.descricao && (
                  <Text fontSize="sm" color="gray.500" noOfLines={1}>
                    {c.descricao}
                  </Text>
                )}
                <Text fontSize="xs" color="gray.500" mt={1}>
                  {c.inicioEm || c.fimEm
                    ? `Período: ${c.inicioEm ? diaBr(c.inicioEm) : "já"} até ${
                        c.fimEm ? diaBr(c.fimEm) : "sem fim"
                      } · `
                    : ""}
                  Para:{" "}
                  {c.perfis?.length
                    ? c.perfis.map(nomePerfil).join(", ")
                    : "todos"}
                </Text>
                <Text fontSize="xs" color="gray.500">
                  Publicado em {new Date(c.createdAt).toLocaleString("pt-BR")} ·{" "}
                  {c.lidos ?? 0} usuário(s) marcaram como lido
                </Text>
              </Box>

              <HStack spacing={3}>
                <Tooltip label={c.ativo ? "Desativar" : "Ativar"}>
                  <Box>
                    <Switch
                      colorScheme="green"
                      isChecked={!!c.ativo}
                      onChange={() => alternarAtivo(c)}
                    />
                  </Box>
                </Tooltip>
                <Tooltip label="Visualizar">
                  <IconButton
                    aria-label="Visualizar"
                    icon={<FiEye />}
                    size="sm"
                    variant="outline"
                    onClick={() => setVisualizar(c)}
                  />
                </Tooltip>
                <Tooltip label="Editar">
                  <IconButton
                    aria-label="Editar"
                    icon={<FiEdit2 />}
                    size="sm"
                    variant="outline"
                    onClick={() => abrirEdicao(c)}
                  />
                </Tooltip>
                <Tooltip label="Excluir">
                  <IconButton
                    aria-label="Excluir"
                    icon={<FiTrash2 />}
                    size="sm"
                    colorScheme="red"
                    variant="outline"
                    onClick={() => {
                      setExcluir(c);
                      confirmar.onOpen();
                    }}
                  />
                </Tooltip>
              </HStack>
            </Flex>
          ))}
        </VStack>
      )}

      {/* Visualizar como o usuário vê */}
      <Modal
        isOpen={!!visualizar}
        onClose={() => setVisualizar(null)}
        size="2xl"
        isCentered
        scrollBehavior="inside"
      >
        <ModalOverlay />
        <ModalContent mx={3}>
          <ModalHeader pr={12}>
            {visualizar?.titulo || "Comunicado"}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            {visualizar && <ComunicadoConteudo comunicado={visualizar} />}
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Edição: texto, período e público (a mídia não muda) */}
      <Modal
        isOpen={!!editando}
        onClose={() => setEditando(null)}
        size="xl"
        scrollBehavior="inside"
      >
        <ModalOverlay />
        <ModalContent mx={3}>
          <ModalHeader>Editar comunicado</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <FormControl>
                <FormLabel>Título (opcional)</FormLabel>
                <Input
                  value={edicao.titulo}
                  maxLength={150}
                  onChange={(e) =>
                    setEdicao({ ...edicao, titulo: e.target.value })
                  }
                />
              </FormControl>
              <FormControl>
                <FormLabel>Descrição (opcional)</FormLabel>
                <Textarea
                  value={edicao.descricao}
                  maxLength={5000}
                  rows={4}
                  onChange={(e) =>
                    setEdicao({ ...edicao, descricao: e.target.value })
                  }
                />
              </FormControl>
              <CamposAgenda
                valor={edicao}
                onChange={(v) => setEdicao({ ...edicao, ...v })}
              />
              <Text fontSize="xs" color="gray.500">
                Para trocar a imagem ou o vídeo, exclua e publique de novo.
              </Text>
            </Stack>
          </ModalBody>
          <ModalFooter gap={3}>
            <Button variant="ghost" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button
              colorScheme="green"
              bg="#00713D"
              _hover={{ bg: "#005a31" }}
              onClick={salvarEdicao}
              isLoading={salvandoEdicao}
            >
              Salvar
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Confirmação de exclusão */}
      <AlertDialog
        isOpen={confirmar.isOpen}
        leastDestructiveRef={cancelarRef}
        onClose={confirmar.onClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent mx={3}>
            <AlertDialogHeader>Excluir comunicado?</AlertDialogHeader>
            <AlertDialogBody>
              O comunicado e o arquivo serão apagados. Para só parar de mostrar,
              use o botão de desativar.
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelarRef} onClick={confirmar.onClose}>
                Cancelar
              </Button>
              <Button colorScheme="red" ml={3} onClick={confirmarExclusao}>
                Excluir
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Container>
  );
}
