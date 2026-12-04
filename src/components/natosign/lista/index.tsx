"use client";
import Loading from "@/app/loading";
import { Session, SessionServer } from "@/types/session";
import {
  Box,
  Button,
  Flex,
  Heading,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  SimpleGrid,
  Spinner,
  Table,
  Tbody,
  Text,
  Th,
  Thead,
  Tr,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MdBadge, MdSearch } from "react-icons/md";
import { TableComponentNatosign } from "./lista";
import { POR_PAGINA } from "./config";

interface DadoCompomentListProps {
  dados: natosign.NatosignGetType | null;
  session: Session.SessionServer | null;
}

const FirlterData = async (
  { nome, status, cca_id, id, pagina, data_inicio, data_fim }: any,
  session: Session.SessionServer | null
) => {
  const params = new URLSearchParams();
  if (nome) params.append("nome", nome);
  if (status) params.append("status", status);
  if (cca_id) params.append("cca_id", cca_id.toString());
  if (id) params.append("id", id);
  if (pagina) params.append("page", pagina.toString());
  if (data_inicio) params.append("data_inicio", data_inicio);
  if (data_fim) params.append("data_fim", data_fim);
  params.append("limit", String(POR_PAGINA));

  const URL = `/api/intelesign/list?${params.toString()}`;

  const response = await fetch(URL, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.token}`,
    },
    cache: "no-store",
  });

  const data = await response.json();
  if (!response.ok) {
    console.error("FirlterData status:", response.status);
    return null;
  }
  return data;
};

const fetchFinanceiroAll = async () => {
  try {
    const resq = await fetch(`/api/financeira/getall`);

    if (!resq.ok) {
      console.error("fetchFinanceiroAll failed:", resq.status, resq.statusText);
      return [];
    }

    const text = await resq.text();
    if (!text) {
      console.warn("fetchFinanceiroAll: Empty response");
      return [];
    }

    try {
      const data = JSON.parse(text);
      return data;
    } catch (parseError) {
      console.error("fetchFinanceiroAll: Invalid JSON response", parseError);
      return [];
    }
  } catch (error) {
    console.error("fetchFinanceiroAll error:", error);
    return [];
  }
};

export const DadoCompomentListNatosign = ({
  dados,
  session,
}: DadoCompomentListProps) => {
  const cardBorderColor = useColorModeValue("gray.200", "gray.700");
  const filtersBg = useColorModeValue("gray.50", "gray.900");
  const tableWrapperBg = useColorModeValue("white", "gray.800");
  const infoTextColor = useColorModeValue("gray.600", "gray.300");
  const headerBg = useColorModeValue("gray.100", "gray.700");

  const [ListaDados, setListaDados] = useState<
    natosign.NatosignObjectType[] | null
  >(null);
  const [DataFinanceiro, setDataFinanceiro] = useState<any>([]);
  const [Total, setTotal] = useState<number>(0);
  const [IsLoading, setIsLoading] = useState<boolean>(false);

  const [nome, setNome] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [ccaId, setCcaId] = useState<number | null>(null);
  const [dataInicio, setDataInicio] = useState<string | null>(null);
  const [dataFim, setDataFim] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [pagina, setPagina] = useState<number>(1);
  const [CarregandoMais, setCarregandoMais] = useState<boolean>(false);
  // Filtro da última busca: as próximas páginas seguem o mesmo filtro
  const filtroAplicado = useRef<Record<string, any>>({});
  const fimDaLista = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (dados) {
      setListaDados(dados.data);
      setTotal(dados.total);
      setPagina(1);
      filtroAplicado.current = {};
    }

    if (session?.user) {
      (async () => {
        if (session.user.hierarquia === "ADM") {
          setDataFinanceiro(await fetchFinanceiroAll());
        } else if (session.user.Financeira) {
          setDataFinanceiro(session.user.Financeira);
        }
      })();
    }
  }, [dados, session]);

  const filtroPrimario = async () => {
    setIsLoading(true);
    const aplicado = {
      nome: nome,
      status: status,
      cca_id: ccaId,
      id: id,
      data_inicio: dataInicio,
      data_fim: dataFim,
    };
    filtroAplicado.current = aplicado;
    const filtro = await FirlterData({ ...aplicado, pagina: 1 }, session);

    if (filtro && filtro.data && filtro.data.length > 0) {
      setListaDados(filtro.data);
      setTotal(filtro.total);
    } else {
      setListaDados(null);
      setTotal(0);
    }
    setPagina(1); // Reseta a página para 1 no estado
    setIsLoading(false);
  };

  const HandleFilterBlank = async () => {
    setIsLoading(true);
    setNome(null);
    setStatus(null);
    setCcaId(null);
    setId(null);
    setDataInicio(null);
    setDataFim(null);
    setPagina(1);
    filtroAplicado.current = {};

    const dadosIniciais = await FirlterData({}, session);
    if (dadosIniciais && dadosIniciais.data) {
      setListaDados(dadosIniciais.data);
      setTotal(dadosIniciais.total);
    }
    setIsLoading(false);
  };

  const temMais = !!ListaDados && ListaDados.length < Total;

  // Busca a próxima página (com o filtro aplicado) e acrescenta no fim
  const carregarMais = useCallback(async () => {
    if (CarregandoMais || IsLoading || !temMais) return;
    setCarregandoMais(true);
    try {
      const proxima = pagina + 1;
      const resposta = await FirlterData(
        { ...filtroAplicado.current, pagina: proxima },
        session
      );
      if (resposta?.data) {
        setListaDados((atual) => {
          // Envelope novo no meio da rolagem desloca as páginas: sem repetir
          const ids = new Set((atual ?? []).map((item) => item.id));
          return [
            ...(atual ?? []),
            ...resposta.data.filter(
              (item: natosign.NatosignObjectType) => !ids.has(item.id)
            ),
          ];
        });
        // Página vazia: chegou ao fim mesmo que o total diga outra coisa
        setTotal(
          resposta.data.length ? resposta.total : ListaDados?.length ?? 0
        );
        setPagina(proxima);
      }
    } catch (error) {
      console.error("Erro ao carregar mais envelopes:", error);
    } finally {
      setCarregandoMais(false);
    }
  }, [CarregandoMais, IsLoading, temMais, pagina, ListaDados, session]);

  // Carrega mais quando o fim da lista aparece na tela
  useEffect(() => {
    const alvo = fimDaLista.current;
    if (!alvo || !temMais) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas[0].isIntersecting) carregarMais();
      },
      { rootMargin: "300px" }
    );
    observador.observe(alvo);
    return () => observador.disconnect();
  }, [carregarMais, temMais]);

  const temFiltrosAtivos = Boolean(
    nome || status || ccaId || id || dataInicio || dataFim
  );

  return (
    <VStack spacing={{ base: 5, md: 6 }} align="stretch" w="full">
      {/* Área de Filtros */}
      <Box
        w="full"
        bg={filtersBg}
        p={{ base: 4, md: 6 }}
        borderRadius="lg"
        borderWidth="1px"
        borderColor={cardBorderColor}
      >
        <Heading size="sm" mb={4} color="#023147" _dark={{ color: "gray.100" }}>
          Filtrar Envelopes
        </Heading>

        <SimpleGrid
          columns={{ base: 1, md: 2, lg: 3, xl: 4, "2xl": 6 }}
          spacing={4}
        >
          <Box>
            <Text
              fontSize="sm"
              fontWeight="medium"
              mb={2}
              color="gray.700"
              _dark={{ color: "gray.300" }}
            >
              ID do Envelope
            </Text>
            <InputGroup>
              <InputLeftElement pointerEvents="none">
                <Icon as={MdBadge} color="gray.400" />
              </InputLeftElement>
              <Input
                type="number"
                placeholder="Digite o ID"
                value={id ?? ""}
                onChange={(e) => setId(e.target.value)}
                bg="white"
                _dark={{ bg: "gray.800", borderColor: "gray.600" }}
                borderColor="gray.300"
                _hover={{ borderColor: "#00713D" }}
                _focus={{
                  borderColor: "#00713D",
                  boxShadow: "0 0 0 1px #00713D",
                }}
              />
            </InputGroup>
          </Box>

          <Box>
            <Text
              fontSize="sm"
              fontWeight="medium"
              mb={2}
              color="gray.700"
              _dark={{ color: "gray.300" }}
            >
              Título ou Signatário
            </Text>
            <InputGroup>
              <InputLeftElement pointerEvents="none">
                <Icon as={MdSearch} color="gray.400" />
              </InputLeftElement>
              <Input
                placeholder="Pesquise por título ou signatário..."
                value={nome ?? ""}
                onChange={(e) => setNome(e.target.value)}
                bg="white"
                _dark={{ bg: "gray.800", borderColor: "gray.600" }}
                borderColor="gray.300"
                _hover={{ borderColor: "#00713D" }}
                _focus={{
                  borderColor: "#00713D",
                  boxShadow: "0 0 0 1px #00713D",
                }}
              />
            </InputGroup>
          </Box>

          <Box>
            <Text
              fontSize="sm"
              fontWeight="medium"
              mb={2}
              color="gray.700"
              _dark={{ color: "gray.300" }}
            >
              Status
            </Text>
            <Select
              placeholder="Selecione..."
              value={status ?? ""}
              onChange={(e) => setStatus(e.target.value)}
              bg="white"
              color="gray.800"
              borderColor="gray.300"
              _hover={{ borderColor: "#00713D" }}
              _focus={{
                borderColor: "#00713D",
                boxShadow: "0 0 0 1px #00713D",
              }}
              _dark={{
                bg: "gray.800",
                borderColor: "gray.600",
                color: "gray.100",
              }}
              sx={{
                "& option": {
                  bg: "white",
                  color: "gray.800",
                },
                "&:is([data-theme='dark']) option, .chakra-ui-dark &option": {
                  bg: "gray.800",
                  color: "gray.100",
                },
              }}
            >
              <option value="done">Concluído</option>
              <option value="waiting">Aguardando</option>
              <option value="signing">Assinando</option>
              <option value="rejected">Rejeitado</option>
              <option value="expired">Expirado</option>
              <option value="canceled">Cancelado</option>
            </Select>
          </Box>

          {session?.user.hierarquia === "ADM" && (
            <Box>
              <Text
                fontSize="sm"
                fontWeight="medium"
                mb={2}
                color="gray.700"
                _dark={{ color: "gray.300" }}
              >
                Financeira (CCA)
              </Text>
              <Select
                placeholder="Selecione..."
                value={ccaId?.toString() ?? ""}
                onChange={(e) => setCcaId(Number(e.target.value))}
                bg="white"
                color="gray.800"
                borderColor="gray.300"
                _hover={{ borderColor: "#00713D" }}
                _focus={{
                  borderColor: "#00713D",
                  boxShadow: "0 0 0 1px #00713D",
                }}
                _dark={{
                  bg: "gray.800",
                  borderColor: "gray.600",
                  color: "gray.100",
                }}
                sx={{
                  "& option": { bg: "white", color: "gray.800" },
                  "&:is([data-theme='dark']) option, .chakra-ui-dark &option": {
                    bg: "gray.800",
                    color: "gray.100",
                  },
                }}
              >
                {DataFinanceiro.map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.fantasia}
                  </option>
                ))}
              </Select>
            </Box>
          )}

          <Box>
            <Text
              fontSize="sm"
              fontWeight="medium"
              mb={2}
              color="gray.700"
              _dark={{ color: "gray.300" }}
            >
              Data Início
            </Text>
            <Input
              type="date"
              value={dataInicio ?? ""}
              onChange={(e) => setDataInicio(e.target.value)}
              bg="white"
              borderColor="gray.300"
              _hover={{ borderColor: "#00713D" }}
              _focus={{
                borderColor: "#00713D",
                boxShadow: "0 0 0 1px #00713D",
              }}
              _dark={{
                bg: "gray.800",
                borderColor: "gray.600",
                color: "gray.100",
              }}
            />
          </Box>

          <Box>
            <Text
              fontSize="sm"
              fontWeight="medium"
              mb={2}
              color="gray.700"
              _dark={{ color: "gray.300" }}
            >
              Data Fim
            </Text>
            <Input
              type="date"
              value={dataFim ?? ""}
              onChange={(e) => setDataFim(e.target.value)}
              bg="white"
              borderColor="gray.300"
              _hover={{ borderColor: "#00713D" }}
              _focus={{
                borderColor: "#00713D",
                boxShadow: "0 0 0 1px #00713D",
              }}
              _dark={{
                bg: "gray.800",
                borderColor: "gray.600",
                color: "gray.100",
              }}
            />
          </Box>
        </SimpleGrid>

        {/* Contador de resultados e botão de limpar filtros */}
        <Flex
          mt={4}
          justify="space-between"
          align="center"
          flexWrap="wrap"
          gap={3}
        >
          <Text fontSize="sm" color={infoTextColor}>
            {Total}{" "}
            {Total === 1 ? "envelope encontrado" : "envelopes encontrados"}
          </Text>

          <Flex gap={2}>
            <Button
              colorScheme="green"
              bg="#00713D"
              size="sm"
              onClick={filtroPrimario}
              _hover={{ bg: "#005a31" }}
              _dark={{
                bg: "#00d672",
                color: "gray.900",
                _hover: { bg: "#00c060" },
              }}
            >
              Filtrar
            </Button>
            {temFiltrosAtivos && (
              <Button
                size="sm"
                variant="ghost"
                colorScheme="red"
                onClick={HandleFilterBlank}
              >
                Limpar Filtros
              </Button>
            )}
          </Flex>
        </Flex>
      </Box>

      {/* Loading */}
      {IsLoading && <Loading />}

      {/* Tabela de Envelopes */}
      {!IsLoading && (
        <Box
          w="full"
          bg={tableWrapperBg}
          borderRadius="lg"
          borderWidth="1px"
          borderColor={cardBorderColor}
          shadow="md"
          overflow="hidden"
        >
          <Box w="full" overflowX="auto">
            <Table variant="simple" size="sm">
              <Thead bg={headerBg}>
                <Tr>
                  <Th
                    minW="80px"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    ID
                  </Th>
                  <Th
                    minW="220px"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    Título
                  </Th>
                  <Th
                    minW="120px"
                    whiteSpace="nowrap"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    Assinaturas
                  </Th>
                  <Th
                    minW="140px"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    Status
                  </Th>
                  <Th
                    minW="160px"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    Data criação
                  </Th>
                  <Th
                    minW="160px"
                    whiteSpace="nowrap"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    Atualizado em
                  </Th>
                  <Th
                    minW="140px"
                    textAlign="center"
                    color="gray.700"
                    _dark={{ color: "gray.300" }}
                  >
                    Funções
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {ListaDados && ListaDados.length > 0 ? (
                  ListaDados.map((item) => (
                    <TableComponentNatosign
                      key={item.UUID}
                      dados={item}
                      session={session ?? null}
                    />
                  ))
                ) : (
                  <Tr>
                    <Th colSpan={7}>
                      <Flex
                        w="full"
                        minH="200px"
                        justifyContent="center"
                        alignItems="center"
                        flexDir="column"
                        gap={4}
                        py={8}
                      >
                        <Text
                          fontSize="lg"
                          color="gray.600"
                          _dark={{ color: "gray.400" }}
                          textAlign="center"
                        >
                          {temFiltrosAtivos
                            ? "Nenhum envelope encontrado com os filtros aplicados"
                            : "Nenhum envelope cadastrado ainda."}
                        </Text>
                      </Flex>
                    </Th>
                  </Tr>
                )}
              </Tbody>
            </Table>
          </Box>

          {/* Rolagem infinita: o fim da lista dispara o próximo carregamento */}
          <Box ref={fimDaLista} h="1px" />
          {ListaDados && ListaDados.length > 0 && (
            <Flex
              px={{ base: 4, md: 6 }}
              py={{ base: 3, md: 4 }}
              justify="center"
              align="center"
              gap={2}
              bg="gray.50"
              _dark={{ bg: "gray.900" }}
              fontSize="sm"
              color={infoTextColor}
            >
              {CarregandoMais ? (
                <>
                  <Spinner size="sm" />
                  <Text>Carregando mais envelopes...</Text>
                </>
              ) : temMais ? (
                <Button size="sm" variant="ghost" onClick={carregarMais}>
                  Mostrando {ListaDados.length} de {Total} · carregar mais
                </Button>
              ) : (
                <Text>Mostrando todos os {ListaDados.length} envelopes</Text>
              )}
            </Flex>
          )}
        </Box>
      )}
    </VStack>
  );
};
